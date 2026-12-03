"""
Drape-Aware & Face-Preserving Virtual Try-On Engine for VOX AI (Objective O4).

Supports TWO-IMAGE Virtual Try-On:
  1. `image_base64` (Customer photo captured from the smart mirror camera)
  2. `garment_image_base64` (Uploaded photo of a dress or silk saree)
  3. Optional `body_landmarks` from browser MediaPipe (`face_box`, `shoulders`, `waist_y`)

Face & Privacy Protection:
  - Processes customer images strictly in memory (`io.BytesIO`), never written to disk.
  - Uses browser MediaPipe landmarks (or OpenCV Haar cascade) to lock & preserve
    the person's exact head, face, glasses, hair, and shoulders.

Providers:
  1. `replicate` (`cuuupid/idm-vton`): Requires `REPLICATE_API_TOKEN`
  2. `gemini`: Two-image multimodal try-on (requires `GEMINI_API_KEY`)
  3. `hf_space` (`yisol/IDM-VTON`): Public/token Gradio API (`HF_TOKEN` optional)
  4. `local_pose_drape`: Pose-aligned single-garment drape compositor that isolates
     the central garment fabric (trimming outer frames/walls) and aligns it cleanly
     from shoulders to lower body without covering the face.
"""

import base64
import io
import json
import os
import time
import requests
from collections import deque
from PIL import Image, ImageDraw, ImageFilter

try:
    import cv2
    import numpy as np
    HAS_CV2 = True
except ImportError:
    HAS_CV2 = False


def build_saree_drape_prompt(item: dict, garment_category: str = "Saree") -> str:
    """Create a face-preserving, drape-aware prompt for saree or dress try-on."""
    cat = (garment_category or item.get("category") or "Saree").strip()
    name = item.get("name", cat)
    if "saree" in cat.lower():
        detail = (
            f"authentic silk saree ({name}) with crisp front pleats, "
            "woven zari border, and neat pleated pallu draped over the left shoulder"
        )
    else:
        detail = f"{cat} ({name}) preserving the exact garment fabric, print, and cut"

    return (
        f"Full-body realistic virtual try-on photo of the person from Image 1 wearing the exact "
        f"garment shown in Image 2 ({detail}). Strictly keep the person's face, hair, skin tone, "
        "pose, and room background from Image 1 unchanged."
    )


def _decode_base64_image(image_base64: str) -> Image.Image:
    if "," in image_base64:
        image_base64 = image_base64.split(",", 1)[1]
    raw = base64.b64decode(image_base64)
    return Image.open(io.BytesIO(raw)).convert("RGBA")


def _encode_image_base64(img: Image.Image, fmt: str = "JPEG") -> str:
    buf = io.BytesIO()
    if fmt.upper() == "JPEG":
        img.convert("RGB").save(buf, format="JPEG", quality=90)
        mime = "image/jpeg"
    else:
        img.save(buf, format="PNG")
        mime = "image/png"
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:{mime};base64,{b64}"


def _resolve_body_geometry(person_img: Image.Image, body_landmarks: dict | None) -> dict:
    """Resolve exact pixel coordinates for face protection & shoulder/torso alignment."""
    w, h = person_img.size

    if body_landmarks and isinstance(body_landmarks, dict):
        fb = body_landmarks.get("face_box")
        sh = body_landmarks.get("shoulders")
        wy = body_landmarks.get("waist_y")
        if fb and sh:
            fx = int(max(0, min(w - 20, fb["x"] * w)))
            fy = int(max(0, min(h - 20, fb["y"] * h)))
            fw = int(max(30, min(w, fb["w"] * w)))
            fh = int(max(30, min(h, fb["h"] * h)))
            lx = int(max(10, min(w - 40, sh["left_x"] * w)))
            rx = int(max(lx + 40, min(w - 10, sh["right_x"] * w)))
            sy = int(max(fy + fh // 2, min(h - 40, sh["y"] * h)))
            waist_y = int(wy * h) if wy else min(h - 20, sy + int((h - sy) * 0.48))
            return {
                "face_box": (fx, fy, fw, fh),
                "left_x": lx,
                "right_x": rx,
                "shoulder_y": sy,
                "waist_y": waist_y,
                "center_x": (lx + rx) // 2,
            }

    # OpenCV Haar cascade fallback (when running locally)
    fx, fy, fw, fh = int(w * 0.39), int(h * 0.10), int(w * 0.22), int(h * 0.22)
    if HAS_CV2:
        try:
            rgb = np.array(person_img.convert("RGB"))
            gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
            cascade_path = os.path.join(cv2.data.haarcascades, "haarcascade_frontalface_default.xml")
            if os.path.exists(cascade_path):
                face_cascade = cv2.CascadeClassifier(cascade_path)
                faces = face_cascade.detectMultiScale(gray, scaleFactor=1.12, minNeighbors=5, minSize=(40, 40))
                if len(faces) > 0:
                    bx, by, bw, bh = max(faces, key=lambda b: b[2] * b[3])
                    fx, fy, fw, fh = int(bx), int(by), int(bw), int(bh)
        except Exception:
            pass

    center_x = fx + fw // 2
    shoulder_y = min(int(h * 0.52), fy + int(fh * 1.25))
    shoulder_half = max(int(w * 0.22), int(fw * 1.45))
    left_x = max(12, center_x - shoulder_half)
    right_x = min(w - 12, center_x + shoulder_half)
    waist_y = min(h - 20, shoulder_y + int((h - shoulder_y) * 0.50))
    return {
        "face_box": (fx, fy, fw, fh),
        "left_x": left_x,
        "right_x": right_x,
        "shoulder_y": shoulder_y,
        "waist_y": waist_y,
        "center_x": center_x,
    }


def _extract_clean_garment_cutout(garment_img: Image.Image) -> Image.Image:
    """
    Border-connected BFS background removal + central mannequin crop so outer walls,
    plants, shelves, and screenshot margins become transparent (no rectangular box).
    """
    rgba = garment_img.convert("RGBA")
    gw, gh = rgba.size

    # Step 1: If wide/landscape product screenshot, trim outer frame margins first
    if gw > 140 and gh > 140 and (gw / gh) > 1.05:
        crop_box = (int(gw * 0.24), int(gh * 0.08), int(gw * 0.76), int(gh * 0.94))
        rgba = rgba.crop(crop_box)
        gw, gh = rgba.size

    # Step 2: Border-connected color-similarity flood-fill (removes room wall/white backdrop)
    # Downscale temporarily for ultra-fast pure-Python BFS mask
    work_w, work_h = min(180, gw), min(220, gh)
    small = rgba.resize((work_w, work_h), Image.Resampling.BILINEAR)
    sp = small.load()

    # Estimate border seed colors from top/left/right edges
    seeds = []
    for x in range(0, work_w, 4):
        seeds.append((x, 0))
    for y in range(0, work_h, 4):
        seeds.append((0, y))
        seeds.append((work_w - 1, y))

    bg_mask = [[False] * work_w for _ in range(work_h)]
    q = deque()
    for sx, sy in seeds:
        r, g, b, a = sp[sx, sy]
        # Skip dark central clothing pixels if they touch bottom edge; allow neutral/bright/wall colors
        if a < 40 or max(r, g, b) > 120:
            bg_mask[sy][sx] = True
            q.append((sx, sy))

    def color_dist(c1, c2):
        return abs(c1[0] - c2[0]) + abs(c1[1] - c2[1]) + abs(c1[2] - c2[2])

    while q:
        cx, cy = q.popleft()
        cur_col = sp[cx, cy]
        for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
            if 0 <= nx < work_w and 0 <= ny < work_h and not bg_mask[ny][nx]:
                nc = sp[nx, ny]
                # Never flood into saturated foreground reds/pinks/golds/blues of silk sarees
                sat = max(nc[0], nc[1], nc[2]) - min(nc[0], nc[1], nc[2])
                if nc[3] < 40 or (sat < 48 and color_dist(cur_col, nc) < 42):
                    bg_mask[ny][nx] = True
                    q.append((nx, ny))

    alpha_small = Image.new("L", (work_w, work_h), 255)
    ap = alpha_small.load()
    for y in range(work_h):
        for x in range(work_w):
            if bg_mask[y][x]:
                ap[x, y] = 0
    alpha_full = alpha_small.resize((gw, gh), Image.Resampling.BILINEAR).filter(ImageFilter.GaussianBlur(radius=1.5))

    orig_alpha = rgba.split()[3]
    merged = Image.new("L", (gw, gh), 0)
    merged.paste(alpha_full, (0, 0), orig_alpha)
    rgba.putalpha(merged)

    bbox = rgba.getbbox()
    if bbox:
        rgba = rgba.crop(bbox)
    return rgba


def _local_pose_aligned_tryon(
    person_img: Image.Image,
    item: dict,
    garment_img: Image.Image | None,
    garment_category: str = "Saree",
    body_landmarks: dict | None = None,
    clothes_mask_img: Image.Image | None = None,
) -> Image.Image:
    """
    Lenskart-style pose & clothes-segmentation aligned garment fitting:
      - When `clothes_mask_img` (MediaPipe multiclass Class 4) is supplied, applies
        the uploaded garment cutout ONLY inside the actual anatomical clothing contour
        with lighting/fold preservation (zero rectangular chest patch).
      - Strictly restores the customer's original face/head/glasses pixels on top.
    """
    w, h = person_img.size
    geom = _resolve_body_geometry(person_img, body_landmarks)
    fx, fy, fw, fh = geom["face_box"]
    left_x, right_x = geom["left_x"], geom["right_x"]
    shoulder_y = geom["shoulder_y"]
    center_x = geom["center_x"]

    result = person_img.copy()
    torso_w = max(90, int((right_x - left_x) * 1.28))
    drape_h = max(100, h - shoulder_y)
    dest_x = max(0, min(w - torso_w, center_x - torso_w // 2))

    if garment_img is not None:
        tex = _extract_clean_garment_cutout(garment_img)
        fitted = tex.resize((torso_w, drape_h), Image.Resampling.LANCZOS)

        # Build full-canvas layer aligned to shoulders/torso
        garment_canvas = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        garment_canvas.paste(fitted, (dest_x, shoulder_y))

        if clothes_mask_img is not None:
            # Resize browser clothes segmentation mask to person frame & soften edges
            c_mask = clothes_mask_img.convert("L").resize((w, h), Image.Resampling.BILINEAR)
            c_mask = c_mask.filter(ImageFilter.GaussianBlur(radius=3))
            g_alpha = garment_canvas.split()[3]
            final_alpha = Image.new("L", (w, h), 0)
            final_alpha.paste(c_mask, (0, 0), g_alpha)
            garment_canvas.putalpha(final_alpha)
            result = Image.alpha_composite(result, garment_canvas)
        else:
            # Smooth anatomical shoulder-to-hem mask fallback (never hard rectangle)
            mask = Image.new("L", (torso_w, drape_h), 0)
            draw = ImageDraw.Draw(mask)
            draw.polygon(
                [
                    (int(torso_w * 0.10), int(drape_h * 0.02)),
                    (int(torso_w * 0.90), int(drape_h * 0.02)),
                    (int(torso_w * 0.98), int(drape_h * 0.42)),
                    (int(torso_w * 0.95), drape_h),
                    (int(torso_w * 0.05), drape_h),
                    (int(torso_w * 0.02), int(drape_h * 0.42)),
                ],
                fill=225,
            )
            draw.ellipse(
                [int(torso_w * 0.32), -int(drape_h * 0.08), int(torso_w * 0.68), int(drape_h * 0.16)],
                fill=0,
            )
            mask = mask.filter(ImageFilter.GaussianBlur(radius=10))
            orig_alpha = fitted.split()[3]
            final_alpha = Image.new("L", (torso_w, drape_h), 0)
            final_alpha.paste(mask, (0, 0), orig_alpha)
            fitted.putalpha(final_alpha)
            result.alpha_composite(fitted, dest=(dest_x, shoulder_y))

    # Strict Face & Head Protection: restore original face/head pixels on top
    pad_x = int(fw * 0.45)
    pad_top = int(fh * 0.55)
    pad_bot = int(fh * 0.18)
    hx1, hy1 = max(0, fx - pad_x), max(0, fy - pad_top)
    hx2, hy2 = min(w, fx + fw + pad_x), min(h, fy + fh + pad_bot)
    if hx2 > hx1 and hy2 > hy1:
        head_crop = person_img.crop((hx1, hy1, hx2, hy2))
        head_mask = Image.new("L", head_crop.size, 0)
        hm_draw = ImageDraw.Draw(head_mask)
        hm_draw.ellipse([2, 2, head_crop.size[0] - 2, head_crop.size[1] - 2], fill=255)
        head_mask = head_mask.filter(ImageFilter.GaussianBlur(radius=8))
        result.paste(head_crop, (hx1, hy1), head_mask)

    return result


def _try_hf_idm_vton_space(
    person_bytes: bytes,
    garment_bytes: bytes | None,
    prompt: str,
    hf_token: str = "",
) -> str | None:
    """Invoke yisol/IDM-VTON Gradio API over HTTP (zero extra Python deps)."""
    if not garment_bytes:
        return None
    base = "https://yisol-idm-vton.hf.space"
    headers = {"Authorization": f"Bearer {hf_token}"} if hf_token else {}

    up1 = requests.post(f"{base}/upload", headers=headers, files={"files": ("person.jpg", person_bytes, "image/jpeg")}, timeout=12)
    up2 = requests.post(f"{base}/upload", headers=headers, files={"files": ("garment.jpg", garment_bytes, "image/jpeg")}, timeout=12)
    if not (up1.ok and up2.ok):
        return None
    p1 = up1.json()[0]
    p2 = up2.json()[0]

    call = requests.post(
        f"{base}/call/tryon",
        headers=headers,
        json={
            "data": [
                {"background": {"path": p1}, "layers": [], "composite": None},
                {"path": p2},
                prompt[:250],
                True,
                False,
                25,
                42,
            ]
        },
        timeout=12,
    )
    if not call.ok:
        return None
    event_id = call.json().get("event_id")
    if not event_id:
        return None

    sse = requests.get(f"{base}/call/tryon/{event_id}", headers=headers, stream=True, timeout=35)
    if not sse.ok:
        return None
    event_name = ""
    for raw_line in sse.iter_lines():
        if not raw_line:
            continue
        line = raw_line.decode("utf-8", errors="ignore")
        if line.startswith("event:"):
            event_name = line.split(":", 1)[1].strip()
        elif line.startswith("data:") and event_name == "complete":
            payload = json.loads(line.split(":", 1)[1].strip())
            if isinstance(payload, list) and payload:
                first = payload[0]
                img_url = first.get("url") if isinstance(first, dict) else None
                if not img_url and isinstance(first, dict) and first.get("path"):
                    img_url = f"{base}/file={first['path']}"
                if img_url:
                    img_res = requests.get(img_url, headers=headers, timeout=15)
                    if img_res.ok:
                        return "data:image/jpeg;base64," + base64.b64encode(img_res.content).decode("ascii")
            break
        elif event_name == "error":
            break
    return None


def _try_gemini_two_image_vton(
    person_bytes: bytes,
    garment_bytes: bytes | None,
    prompt: str,
    api_key: str,
) -> str | None:
    model = os.environ.get("GEMINI_IMAGE_MODEL", "gemini-2.0-flash-exp-image-generation")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    parts = [
        {"text": prompt},
        {"inline_data": {"mime_type": "image/jpeg", "data": base64.b64encode(person_bytes).decode("ascii")}},
    ]
    if garment_bytes:
        parts.append({"inline_data": {"mime_type": "image/jpeg", "data": base64.b64encode(garment_bytes).decode("ascii")}})

    resp = requests.post(
        url,
        json={"contents": [{"parts": parts}], "generationConfig": {"responseModalities": ["TEXT", "IMAGE"]}},
        timeout=25,
    )
    if not resp.ok:
        return None
    for cand in resp.json().get("candidates", []):
        for part in cand.get("content", {}).get("parts", []):
            inline = part.get("inlineData") or part.get("inline_data")
            if inline and inline.get("data"):
                mime = inline.get("mimeType") or inline.get("mime_type") or "image/png"
                return f"data:{mime};base64,{inline['data']}"
    return None


def _try_replicate_idm_vton(
    person_b64: str,
    garment_b64: str | None,
    prompt: str,
    token: str,
    category: str = "dresses",
) -> str | None:
    if not garment_b64:
        return None
    if not person_b64.startswith("data:"):
        person_b64 = f"data:image/jpeg;base64,{person_b64}"
    if not garment_b64.startswith("data:"):
        garment_b64 = f"data:image/jpeg;base64,{garment_b64}"

    version = os.environ.get(
        "REPLICATE_IDM_VTON_VERSION",
        "c871bb9b046607b680449ecbae55fd8c6d945e0a1948644bf2361b3d021d3ff4",
    )
    resp = requests.post(
        "https://api.replicate.com/v1/predictions",
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json", "Prefer": "wait=25"},
        json={
            "version": version,
            "input": {
                "human_img": person_b64,
                "garm_img": garment_b64,
                "garment_des": prompt[:300],
                "category": "dresses" if "dress" in category.lower() or "saree" in category.lower() else "upper_body",
            },
        },
        timeout=28,
    )
    if not resp.ok:
        return None
    output = resp.json().get("output")
    out_url = output[0] if isinstance(output, list) and output else (output if isinstance(output, str) else None)
    if out_url:
        img_res = requests.get(out_url, timeout=15)
        if img_res.ok:
            return "data:image/jpeg;base64," + base64.b64encode(img_res.content).decode("ascii")
    return None


def run_virtual_tryon(
    image_base64: str,
    item: dict,
    garment_image_base64: str | None = None,
    garment_category: str = "Saree",
    body_landmarks: dict | None = None,
    clothes_mask_base64: str | None = None,
) -> dict:
    """
    Execute face-preserving two-image Virtual Try-On strictly in memory.
    Returns `{ preview_image_base64, prompt_used, provider, latency_ms }`.
    """
    t0 = time.perf_counter()
    prompt = build_saree_drape_prompt(item, garment_category=garment_category)
    provider_pref = (os.environ.get("VTON_PROVIDER") or "auto").lower().strip()

    person_img = _decode_base64_image(image_base64)
    p_buf = io.BytesIO()
    person_img.convert("RGB").save(p_buf, format="JPEG", quality=90)
    person_bytes = p_buf.getvalue()

    garment_img = None
    garment_bytes = None
    effective_garment_b64 = garment_image_base64 or (
        item.get("image_url") if (item.get("image_url") or "").startswith("data:image/") else None
    )
    if effective_garment_b64:
        try:
            garment_img = _decode_base64_image(effective_garment_b64)
            g_buf = io.BytesIO()
            garment_img.convert("RGB").save(g_buf, format="JPEG", quality=90)
            garment_bytes = g_buf.getvalue()
        except Exception:
            garment_img = None
            garment_bytes = None

    preview_b64 = None
    used_provider = "local_pose_drape"

    replicate_token = os.environ.get("REPLICATE_API_TOKEN", "").strip()
    gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()
    hf_token = os.environ.get("HF_TOKEN", "").strip()

    if provider_pref in ("auto", "replicate") and replicate_token and effective_garment_b64:
        try:
            preview_b64 = _try_replicate_idm_vton(
                image_base64, effective_garment_b64, prompt, replicate_token, category=garment_category
            )
            if preview_b64:
                used_provider = "replicate_idm_vton"
        except Exception:
            preview_b64 = None

    if not preview_b64 and provider_pref in ("auto", "gemini") and gemini_key:
        try:
            preview_b64 = _try_gemini_two_image_vton(person_bytes, garment_bytes, prompt, gemini_key)
            if preview_b64:
                used_provider = "gemini_two_image_vton"
        except Exception:
            preview_b64 = None

    # Only call Hugging Face IDM-VTON Space automatically when HF_TOKEN is present or explicitly requested
    # (prevents Vercel 10s serverless timeout on public ZeroGPU queues when running unauthenticated)
    if not preview_b64 and (hf_token or provider_pref == "hf_space") and garment_bytes:
        try:
            preview_b64 = _try_hf_idm_vton_space(person_bytes, garment_bytes, prompt, hf_token=hf_token)
            if preview_b64:
                used_provider = "hf_idm_vton"
        except Exception:
            preview_b64 = None

    if not preview_b64:
        clothes_mask_img = None
        if clothes_mask_base64:
            try:
                clothes_mask_img = _decode_base64_image(clothes_mask_base64)
            except Exception:
                clothes_mask_img = None
        composited = _local_pose_aligned_tryon(
            person_img,
            item,
            garment_img=garment_img,
            garment_category=garment_category,
            body_landmarks=body_landmarks,
            clothes_mask_img=clothes_mask_img,
        )
        if clothes_mask_img is not None:
            clothes_mask_img.close()
        preview_b64 = _encode_image_base64(composited, fmt="JPEG")
        used_provider = "ar_clothes_segmented_drape" if clothes_mask_img is not None else "local_pose_drape"

    del person_bytes
    if garment_bytes is not None:
        del garment_bytes
    person_img.close()
    if garment_img is not None:
        garment_img.close()

    latency_ms = int((time.perf_counter() - t0) * 1000)
    return {
        "preview_image_base64": preview_b64,
        "prompt_used": prompt,
        "provider": used_provider,
        "latency_ms": latency_ms,
    }
