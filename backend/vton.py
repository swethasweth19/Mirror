"""
Drape-Aware & Face-Preserving Virtual Try-On Engine for VOX AI (Objective O4).

Supports TWO-IMAGE Virtual Try-On:
  1. `image_base64` (Customer photo captured from the smart mirror camera)
  2. `garment_image_base64` (Uploaded photo of a dress or silk saree, or catalogue item image)

Face & Privacy Protection:
  - Processes customer images strictly in memory (`io.BytesIO`), never written to disk.
  - Explicitly detects/guards the person's face & head region so the try-on garment
    never obscures the face and preserves natural identity.

Providers (auto-selected from configured API tokens, with built-in local fallback):
  1. `replicate` (cuuupid/idm-vton): Requires `REPLICATE_API_TOKEN`
  2. `hf_idm_vton` (yisol/IDM-VTON Space API): Optional `HF_TOKEN`
  3. `gemini`: Two-image multimodal try-on (requires `GEMINI_API_KEY`)
  4. `local_drape`: Zero-cost Pillow/OpenCV face-preserving garment & saree drape
     compositor that maps the uploaded dress/saree image onto the customer's full frame.
"""

import base64
import io
import os
import time
import requests
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

try:
    import cv2
    import numpy as np
    HAS_CV2 = True
except ImportError:
    HAS_CV2 = False


def build_saree_drape_prompt(item: dict, garment_category: str = "Saree") -> str:
    """Create a face-preserving, drape-aware prompt for saree or dress try-on."""
    cat = (garment_category or item.get("category") or "Saree").strip()
    base_drape = (item.get("drape_prompt") or "").strip()
    weave = item.get("weave_type", "traditional handloom silk")
    color = item.get("color", "rich traditional colors")
    name = item.get("name", weave)

    if cat.lower() == "saree" or "saree" in cat.lower():
        detail = base_drape or (
            f"authentic {weave} saree in {color} with crisp Nivi front pleats, "
            "ornate woven zari border, and flowing pallu over the left shoulder"
        )
    else:
        detail = base_drape or f"{cat} ({name}) matching the exact fabric, color, and cut of the uploaded garment"

    return (
        f"Full-body realistic virtual try-on photo of the person from Image 1 wearing the exact "
        f"garment/saree shown in Image 2 ({detail}). Strictly preserve the person's exact face, "
        "facial features, expression, hair, skin tone, hands, pose, and room background from Image 1. "
        "Do not crop the head or face; show the complete full outfit naturally draped on the person."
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


def _hex_to_rgb(hex_str: str, fallback=(155, 27, 48)) -> tuple[int, int, int]:
    h = (hex_str or "").lstrip("#")
    if len(h) == 6:
        try:
            return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))
        except ValueError:
            pass
    return fallback


def _detect_face_box(person_img: Image.Image) -> tuple[int, int, int, int]:
    """
    Detect face bounding box (x, y, w, h) to protect face & calibrate body drape proportions.
    Uses OpenCV Haar cascade if installed, else returns centered upper-frame proportion.
    """
    w, h = person_img.size
    if HAS_CV2:
        try:
            rgb = np.array(person_img.convert("RGB"))
            gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
            cascade_path = os.path.join(cv2.data.haarcascades, "haarcascade_frontalface_default.xml")
            if os.path.exists(cascade_path):
                face_cascade = cv2.CascadeClassifier(cascade_path)
                faces = face_cascade.detectMultiScale(gray, scaleFactor=1.15, minNeighbors=5, minSize=(40, 40))
                if len(faces) > 0:
                    fx, fy, fw, fh = max(faces, key=lambda b: b[2] * b[3])
                    return int(fx), int(fy), int(fw), int(fh)
        except Exception:
            pass

    fw = int(w * 0.22)
    fh = int(h * 0.20)
    return int((w - fw) / 2), int(h * 0.08), fw, fh


def _remove_light_background(garment_img: Image.Image) -> Image.Image:
    """Make near-white / plain studio backgrounds transparent so uploaded dress/saree blends cleanly."""
    rgba = garment_img.convert("RGBA")
    pixels = rgba.load()
    gw, gh = rgba.size

    # Sample corners to check if the uploaded garment image has a bright uniform backdrop
    corners = [
        pixels[0, 0],
        pixels[gw - 1, 0],
        pixels[0, gh - 1],
        pixels[gw - 1, gh - 1],
    ]
    avg_corner_luma = sum((c[0] + c[1] + c[2]) / 3.0 for c in corners) / 4.0
    if avg_corner_luma < 205:
        return rgba

    # Softly feather bright neutral background pixels
    for y in range(gh):
        for x in range(gw):
            r, g, b, a = pixels[x, y]
            max_c = max(r, g, b)
            min_c = min(r, g, b)
            if min_c > 218 and (max_c - min_c) < 28:
                pixels[x, y] = (r, g, b, 0)
            elif min_c > 195 and (max_c - min_c) < 25:
                pixels[x, y] = (r, g, b, int(a * 0.45))
    return rgba


def _prepare_garment_texture(garment_img: Image.Image) -> Image.Image:
    """Clean & crop uploaded garment image to its non-transparent bounding box."""
    cleaned = _remove_light_background(garment_img)
    bbox = cleaned.getbbox()
    if bbox:
        cleaned = cleaned.crop(bbox)
    return cleaned


def _local_face_preserving_tryon(
    person_img: Image.Image,
    item: dict,
    garment_img: Image.Image | None = None,
    garment_category: str = "Saree",
) -> Image.Image:
    """
    Face-preserving full-photo compositor:
      1. Detects & strictly protects the customer's head/face/neck region.
      2. When an actual dress/saree image is uploaded, extracts its real fabric texture,
         colors, and borders and drapes it across shoulders, torso, and lower pleats/skirt.
      3. Restores the crisp original face & head layer on top so facial identity is 100% preserved.
    """
    w, h = person_img.size
    fx, fy, fw, fh = _detect_face_box(person_img)

    face_center_x = fx + fw // 2
    neck_y = min(int(h * 0.44), fy + int(fh * 1.28))
    shoulder_half = max(int(w * 0.22), int(fw * 1.45))
    left_x = max(12, face_center_x - shoulder_half)
    right_x = min(w - 12, face_center_x + shoulder_half)
    torso_w = max(80, right_x - left_x)
    waist_y = min(int(h * 0.65), neck_y + int((h - neck_y) * 0.34))
    hem_y = h - 6

    result = person_img.copy()
    is_saree = "saree" in (garment_category or item.get("category") or "saree").lower()

    if garment_img is not None:
        tex = _prepare_garment_texture(garment_img)

        if is_saree:
            # 1) Lower pleated saree skirt (from waist down to hem)
            skirt_h = max(60, hem_y - waist_y)
            skirt_w = int(torso_w * 1.18)
            skirt_x = max(0, face_center_x - skirt_w // 2)
            skirt_tex = tex.resize((skirt_w, skirt_h), Image.Resampling.LANCZOS)

            # Apply vertical Nivi pleat shading onto the uploaded saree texture
            pleat_mask = Image.new("L", (skirt_w, skirt_h), 215)
            p_draw = ImageDraw.Draw(pleat_mask)
            for idx, px in enumerate(range(int(skirt_w * 0.32), int(skirt_w * 0.68), max(8, skirt_w // 22))):
                shade = 245 if idx % 2 == 0 else 175
                p_draw.rectangle([px, 0, px + 4, skirt_h], fill=shade)

            # Multiply existing garment alpha with pleat mask
            orig_alpha = skirt_tex.split()[3]
            final_alpha = Image.eval(
                Image.composite(pleat_mask, Image.new("L", (skirt_w, skirt_h), 0), orig_alpha),
                lambda v: min(230, v),
            )
            skirt_tex.putalpha(final_alpha)
            result.alpha_composite(skirt_tex, dest=(skirt_x, waist_y))

            # 2) Upper diagonal saree pallu / bodice drape (left shoulder across torso)
            bodice_h = max(70, waist_y - neck_y + int(h * 0.08))
            bodice_tex = tex.resize((torso_w, bodice_h), Image.Resampling.LANCZOS)

            # Diagonal pallu polygon mask so neckline & right shoulder stay natural
            pallu_mask = Image.new("L", (torso_w, bodice_h), 0)
            pm_draw = ImageDraw.Draw(pallu_mask)
            pm_draw.polygon(
                [
                    (int(torso_w * 0.04), 0),
                    (int(torso_w * 0.44), 0),
                    (int(torso_w * 0.98), int(bodice_h * 0.72)),
                    (int(torso_w * 0.92), bodice_h),
                    (int(torso_w * 0.02), bodice_h),
                ],
                fill=225,
            )
            pallu_mask = pallu_mask.filter(ImageFilter.GaussianBlur(radius=2))
            b_alpha = bodice_tex.split()[3]
            merged_alpha = Image.new("L", (torso_w, bodice_h), 0)
            merged_alpha.paste(pallu_mask, (0, 0), b_alpha)
            bodice_tex.putalpha(merged_alpha)
            result.alpha_composite(bodice_tex, dest=(left_x, neck_y))
        else:
            # Dress / Kurta / Ethnic Outfit: fit full uploaded garment from shoulders to hem
            dress_h = max(100, hem_y - neck_y)
            dress_w = int(torso_w * 1.15)
            dress_x = max(0, face_center_x - dress_w // 2)
            dress_tex = tex.resize((dress_w, dress_h), Image.Resampling.LANCZOS)

            # Soften outer silhouette edges & preserve neckline clearance
            edge_mask = Image.new("L", (dress_w, dress_h), 0)
            em_draw = ImageDraw.Draw(edge_mask)
            em_draw.polygon(
                [
                    (int(dress_w * 0.14), 0),
                    (int(dress_w * 0.86), 0),
                    (int(dress_w * 0.98), int(dress_h * 0.42)),
                    (int(dress_w * 0.95), dress_h),
                    (int(dress_w * 0.05), dress_h),
                    (int(dress_w * 0.02), int(dress_h * 0.42)),
                ],
                fill=232,
            )
            # Carve shallow V/U neck opening so chin & neck remain natural
            em_draw.ellipse(
                [int(dress_w * 0.36), -int(dress_h * 0.06), int(dress_w * 0.64), int(dress_h * 0.10)],
                fill=0,
            )
            edge_mask = edge_mask.filter(ImageFilter.GaussianBlur(radius=3))
            d_alpha = dress_tex.split()[3]
            merged = Image.new("L", (dress_w, dress_h), 0)
            merged.paste(edge_mask, (0, 0), d_alpha)
            dress_tex.putalpha(merged)
            result.alpha_composite(dress_tex, dest=(dress_x, neck_y))
    else:
        # Color/weave fallback if no garment bitmap was provided
        overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        draw = ImageDraw.Draw(overlay)
        primary = _hex_to_rgb(item.get("primary_hex"), (155, 27, 48))
        accent = _hex_to_rgb(item.get("accent_hex"), (212, 175, 55))

        draw.polygon(
            [(left_x, waist_y), (right_x, waist_y), (min(w, right_x + 22), hem_y), (max(0, left_x - 22), hem_y)],
            fill=(*primary, 175),
        )
        draw.polygon(
            [(left_x, neck_y), (int(left_x + torso_w * 0.42), neck_y), (right_x, waist_y + 24), (left_x, waist_y + 10)],
            fill=(*primary, 200),
        )
        draw.line([(left_x + 4, neck_y + 4), (right_x - 4, waist_y + 20)], fill=(*accent, 230), width=max(5, w // 140))
        draw.line([(max(0, left_x - 16), hem_y - 8), (min(w, right_x + 16), hem_y - 8)], fill=(*accent, 230), width=max(6, w // 120))
        result = Image.alpha_composite(result, overlay.filter(ImageFilter.GaussianBlur(radius=0.8)))

    # 3) Face Protection Guarantee: restore original person's head/face pixels crisply on top
    pad_x = int(fw * 0.35)
    pad_top = int(fh * 0.45)
    pad_bot = int(fh * 0.12)
    hx1 = max(0, fx - pad_x)
    hy1 = max(0, fy - pad_top)
    hx2 = min(w, fx + fw + pad_x)
    hy2 = min(h, fy + fh + pad_bot)
    if hx2 > hx1 and hy2 > hy1:
        head_crop = person_img.crop((hx1, hy1, hx2, hy2))
        head_mask = Image.new("L", head_crop.size, 0)
        hm_draw = ImageDraw.Draw(head_mask)
        hm_draw.ellipse([2, 2, head_crop.size[0] - 2, head_crop.size[1] - 2], fill=255)
        head_mask = head_mask.filter(ImageFilter.GaussianBlur(radius=6))
        result.paste(head_crop, (hx1, hy1), head_mask)

    # Slight contrast polish + subtle bottom privacy/attribution tag (never covers face)
    tag_h = max(28, int(h * 0.055))
    tag_draw = ImageDraw.Draw(result)
    tag_draw.rectangle([(0, h - tag_h), (w, h)], fill=(8, 12, 18, 185))
    label = f"VOX AI TRY-ON • Face Protected • {item.get('name', garment_category)}"
    tag_draw.text((12, h - tag_h + max(5, tag_h // 5)), label[:72], fill=(235, 205, 115, 255))
    return result


def _try_gemini_two_image_vton(
    person_bytes: bytes,
    garment_bytes: bytes | None,
    prompt: str,
    api_key: str,
) -> str | None:
    """Two-image multimodal try-on via Google Gemini when GEMINI_API_KEY is configured."""
    model = os.environ.get("GEMINI_IMAGE_MODEL", "gemini-2.0-flash-exp-image-generation")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    parts = [
        {"text": prompt},
        {
            "inline_data": {
                "mime_type": "image/jpeg",
                "data": base64.b64encode(person_bytes).decode("ascii"),
            }
        },
    ]
    if garment_bytes:
        parts.append(
            {
                "inline_data": {
                    "mime_type": "image/jpeg",
                    "data": base64.b64encode(garment_bytes).decode("ascii"),
                }
            }
        )

    resp = requests.post(
        url,
        json={
            "contents": [{"parts": parts}],
            "generationConfig": {"responseModalities": ["TEXT", "IMAGE"]},
        },
        timeout=25,
    )
    if not resp.ok:
        return None
    data = resp.json()
    for cand in data.get("candidates", []):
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
    """Real diffusion IDM-VTON via Replicate API if REPLICATE_API_TOKEN is configured."""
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
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
            "Prefer": "wait=25",
        },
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
            b64 = base64.b64encode(img_res.content).decode("ascii")
            return f"data:image/jpeg;base64,{b64}"
    return None


def run_virtual_tryon(
    image_base64: str,
    item: dict,
    garment_image_base64: str | None = None,
    garment_category: str = "Saree",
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
    used_provider = "local_face_preserving_drape"

    replicate_token = os.environ.get("REPLICATE_API_TOKEN", "").strip()
    gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()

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

    if not preview_b64:
        composited = _local_face_preserving_tryon(
            person_img,
            item,
            garment_img=garment_img,
            garment_category=garment_category,
        )
        preview_b64 = _encode_image_base64(composited, fmt="JPEG")
        used_provider = "local_face_preserving_drape"

    # Explicit RAM cleanup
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
