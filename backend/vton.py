"""
Diffusion-Based Virtual Saree Try-On Engine for VOX AI.

Pipeline (applied identically to BOTH catalogue sarees and user-uploaded sarees):
  1. Person Preprocessing & Pose/Segmentation Conditioning:
       - Normalizes customer photograph strictly in RAM (`io.BytesIO`, zero disk retention).
       - Uses MediaPipe 33-keypoint pose landmarks & multi-class segmentation masks
         (or OpenCV Haar/silhouette fallback) to generate an anatomical saree inpaint mask
         covering shoulders, torso, waist, hips, and lower skirt while strictly keeping
         head, face, hair, forearms/hands, and background unmasked.
  2. Garment Conditioning:
       - Isolates saree fabric from studio walls, mannequin neck pegs, and stands,
         then normalizes onto a clean 768x1024 #FFFFFF studio canvas + drape prompt.
  3. Diffusion Virtual Try-On Backends (NO fake image overlays):
       - `local_catvton`: Local CUDA FP16 CatVTON (`diffusers`, requires NVIDIA GPU + weights)
       - `replicate`: Replicate `cuuupid/idm-vton` (`REPLICATE_API_TOKEN`)
       - `fal`: fal.ai `fal-ai/fashn/tryon/v1.5` (`FAL_KEY`)
       - `gemini`: Google Gemini image generation (`GEMINI_API_KEY`)
       - `hf_idm_vton`: Hugging Face `yisol/IDM-VTON` SDXL diffusion Space with custom
         RGBA saree inpaint mask (`HF_TOKEN` optional; supports async job start for Vercel)
  4. Explicit Error Handling:
       - Raises `VTONUnavailableError` when all diffusion backends fail or are missing,
         rather than returning fake overlays or hardcoded outputs.
"""

from __future__ import annotations

import base64
import io
import json
import os
import time
from collections import deque

import requests
from PIL import Image, ImageDraw, ImageFilter

try:
    import cv2
    import numpy as np

    HAS_CV2 = True
except ImportError:
    HAS_CV2 = False
    cv2 = None  # type: ignore
    np = None  # type: ignore

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRONTEND_DIR = os.path.join(BASE_DIR, "frontend")

HF_IDM_VTON_BASE = "https://yisol-idm-vton.hf.space"


class VTONUnavailableError(RuntimeError):
    """Raised when no diffusion virtual try-on backend succeeded."""

    def __init__(self, message: str, warnings: list[str] | None = None, capabilities: dict | None = None):
        super().__init__(message)
        self.warnings = warnings or []
        self.capabilities = capabilities or {}


def get_vton_capabilities() -> dict:
    """Report truthfully which diffusion VTON backends are available."""
    cuda_ok = False
    gpu_name = None
    has_diffusers = False
    try:
        import torch

        cuda_ok = bool(torch.cuda.is_available())
        if cuda_ok:
            gpu_name = torch.cuda.get_device_name(0)
    except Exception:
        pass
    try:
        import diffusers  # noqa: F401

        has_diffusers = True
    except Exception:
        pass

    catvton_dir = os.environ.get("CATVTON_MODEL_PATH", "").strip()
    local_catvton_ready = bool(cuda_ok and has_diffusers and catvton_dir and os.path.isdir(catvton_dir))

    return {
        "diffusion_required": True,
        "local_catvton": local_catvton_ready,
        "cuda_available": cuda_ok,
        "gpu_name": gpu_name,
        "has_diffusers": has_diffusers,
        "replicate": bool(os.environ.get("REPLICATE_API_TOKEN", "").strip()),
        "fal": bool(os.environ.get("FAL_KEY", "").strip()),
        "gemini": bool(os.environ.get("GEMINI_API_KEY", "").strip()),
        "hf_idm_vton": True,  # Public Space accessible (HF_TOKEN increases quota/priority)
        "hf_token_configured": bool(os.environ.get("HF_TOKEN", "").strip()),
        "configured_provider": (os.environ.get("VTON_PROVIDER") or "auto").lower().strip(),
    }


def build_saree_drape_prompt(item: dict, garment_category: str = "Saree") -> str:
    """Create a face-preserving, drape-aware prompt specifying pleats, pallu, and border."""
    cat = (garment_category or item.get("category") or "Saree").strip()
    name = item.get("name", cat)
    base_drape = (item.get("drape_prompt") or "").strip()
    weave = item.get("weave_type", "handloom silk")
    color = item.get("color", "")

    if "saree" in cat.lower():
        detail = (
            base_drape
            or f"authentic {weave} saree ({name}, {color}) with matching fitted blouse, "
            "crisp vertical Nivi front pleats, continuous woven zari border, and neat pleated pallu draped over the left shoulder"
        )
    else:
        detail = base_drape or f"{cat} ({name}, {color}) preserving the exact fabric weave, pattern, and silhouette"

    return (
        f"Full-body photorealistic virtual try-on of the person wearing the exact garment shown ({detail}). "
        "Keep the customer's exact face, expression, hair, skin tone, hands, pose, and background unchanged."
    )


def _decode_base64_image(image_base64: str) -> Image.Image:
    if "," in image_base64:
        image_base64 = image_base64.split(",", 1)[1]
    raw = base64.b64decode(image_base64)
    return Image.open(io.BytesIO(raw)).convert("RGBA")


def _encode_image_base64(img: Image.Image, fmt: str = "JPEG") -> str:
    buf = io.BytesIO()
    if fmt.upper() == "JPEG":
        img.convert("RGB").save(buf, format="JPEG", quality=92)
        mime = "image/jpeg"
    else:
        img.save(buf, format="PNG")
        mime = "image/png"
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:{mime};base64,{b64}"


def _load_garment_image(garment_image_base64: str | None, item: dict | None) -> Image.Image | None:
    """Load garment image from base64, local /assets/... file, or http(s) URL."""
    src = garment_image_base64 or ((item or {}).get("image_url") or "").strip()
    if not src:
        return None

    try:
        if src.startswith("data:image/") or (len(src) > 256 and not src.startswith(("/", "http"))):
            return _decode_base64_image(src)
        if src.startswith("/"):
            local_path = os.path.normpath(os.path.join(FRONTEND_DIR, src.lstrip("/")))
            if local_path.startswith(FRONTEND_DIR) and os.path.isfile(local_path):
                return Image.open(local_path).convert("RGBA")
        if src.startswith(("http://", "https://")):
            resp = requests.get(src, timeout=8)
            if resp.ok:
                return Image.open(io.BytesIO(resp.content)).convert("RGBA")
    except Exception:
        return None
    return None


def _resolve_body_geometry(person_img: Image.Image, body_landmarks: dict | None) -> dict:
    """Resolve customer body keypoints for diffusion inpaint mask construction."""
    w, h = person_img.size

    if body_landmarks and isinstance(body_landmarks, dict):
        fb = body_landmarks.get("face_box")
        sh = body_landmarks.get("shoulders")
        if fb and sh:
            fx = int(max(0, min(w - 20, fb["x"] * w)))
            fy = int(max(0, min(h - 20, fb["y"] * h)))
            fw = int(max(24, min(w, fb["w"] * w)))
            fh = int(max(24, min(h, fb["h"] * h)))

            lx = int(max(8, min(w - 40, sh["left_x"] * w)))
            rx = int(max(lx + 40, min(w - 8, sh["right_x"] * w)))
            sy = int(max(fy + int(fh * 0.55), min(h - 50, sh["y"] * h)))

            wy_norm = body_landmarks.get("waist_y")
            waist_y = int(wy_norm * h) if wy_norm else min(h - 25, sy + int((h - sy) * 0.45))
            waist_y = max(sy + int((h - sy) * 0.22), min(h - 20, waist_y))

            hips = body_landmarks.get("hips") or {}
            hip_lx = int(hips.get("left_x", max(0.03, (lx / w) - 0.03)) * w) if hips else max(6, lx - int((rx - lx) * 0.06))
            hip_rx = int(hips.get("right_x", min(0.97, (rx / w) + 0.03)) * w) if hips else min(w - 6, rx + int((rx - lx) * 0.06))

            ankles = body_landmarks.get("ankles") or {}
            torso_h = max(45, waist_y - sy)
            if ankles and ankles.get("y") and 0.60 <= ankles["y"] <= 1.05:
                hem_y = int(min(h - 2, max(waist_y + 40, ankles["y"] * h)))
            else:
                hem_y = int(min(h - 2, waist_y + int(torso_h * 1.85)))

            neck_y = min(sy - 2, max(fy + fh - 4, int(fy + fh * 0.96)))

            arms = {}
            for key in ("left_elbow", "right_elbow", "left_wrist", "right_wrist"):
                pt = body_landmarks.get(key)
                if isinstance(pt, dict) and "x" in pt and "y" in pt:
                    arms[key] = (int(pt["x"] * w), int(pt["y"] * h))

            return {
                "face_box": (fx, fy, fw, fh),
                "neck_y": neck_y,
                "left_x": lx,
                "right_x": rx,
                "shoulder_y": sy,
                "waist_y": waist_y,
                "hip_lx": min(hip_lx, hip_rx - 30),
                "hip_rx": max(hip_rx, hip_lx + 30),
                "hem_y": hem_y,
                "center_x": (lx + rx) // 2,
                "arms": arms,
            }

    # OpenCV Haar cascade fallback for uploads without browser pose landmarks
    fx, fy, fw, fh = int(w * 0.38), int(h * 0.08), int(w * 0.24), int(h * 0.18)
    if HAS_CV2:
        try:
            rgb = np.array(person_img.convert("RGB"))
            gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
            cascade_path = os.path.join(cv2.data.haarcascades, "haarcascade_frontalface_default.xml")
            if os.path.exists(cascade_path):
                face_cascade = cv2.CascadeClassifier(cascade_path)
                faces = face_cascade.detectMultiScale(gray, scaleFactor=1.12, minNeighbors=5, minSize=(32, 32))
                if len(faces) > 0:
                    bx, by, bw, bh = max(faces, key=lambda b: b[2] * b[3])
                    fx, fy, fw, fh = int(bx), int(by), int(bw), int(bh)
        except Exception:
            pass

    center_x = fx + fw // 2
    neck_y = min(int(h * 0.45), fy + int(fh * 1.05))
    shoulder_y = min(int(h * 0.50), fy + int(fh * 1.28))
    shoulder_half = max(int(w * 0.21), int(fw * 1.45))
    lx = max(10, center_x - shoulder_half)
    rx = min(w - 10, center_x + shoulder_half)
    torso_h = max(int(fw * 2.0), int((h - shoulder_y) * 0.42))
    waist_y = min(h - 20, shoulder_y + torso_h)
    hem_y = min(h - 2, waist_y + int(torso_h * 1.85))
    return {
        "face_box": (fx, fy, fw, fh),
        "neck_y": neck_y,
        "left_x": lx,
        "right_x": rx,
        "shoulder_y": shoulder_y,
        "waist_y": waist_y,
        "hip_lx": max(8, lx - int((rx - lx) * 0.08)),
        "hip_rx": min(w - 8, rx + int((rx - lx) * 0.08)),
        "hem_y": hem_y,
        "center_x": center_x,
        "arms": {},
    }


def _extract_clean_garment_cutout(garment_img: Image.Image) -> Image.Image:
    """Segment saree/garment cleanly from studio backdrop & mannequin neck/stand artifacts."""
    if HAS_CV2:
        try:
            rgba = garment_img.convert("RGBA")
            gw, gh = rgba.size
            scale = min(1.0, 640.0 / max(gw, gh))
            rw, rh = max(32, int(gw * scale)), max(32, int(gh * scale))
            arr = np.array(rgba.resize((rw, rh), Image.Resampling.LANCZOS))
            rgb = arr[:, :, :3]
            orig_alpha = arr[:, :, 3]

            border_pixels = np.concatenate(
                [
                    rgb[0:3, :, :].reshape(-1, 3),
                    rgb[-3:, :, :].reshape(-1, 3),
                    rgb[:, 0:3, :].reshape(-1, 3),
                    rgb[:, -3:, :].reshape(-1, 3),
                ],
                axis=0,
            )
            bg_med = np.median(border_pixels, axis=0)
            dist_bg = np.linalg.norm(rgb.astype(np.float32) - bg_med.astype(np.float32), axis=2)
            hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
            sat = hsv[:, :, 1].astype(np.float32)
            val = hsv[:, :, 2].astype(np.float32)

            if np.mean(orig_alpha < 30) > 0.15:
                fg_mask = (orig_alpha > 40).astype(np.uint8) * 255
            else:
                gc_mask = np.full((rh, rw), cv2.GC_PR_BGD, dtype=np.uint8)
                gc_mask[dist_bg < 22] = cv2.GC_BGD
                gc_mask[0:4, :] = cv2.GC_BGD
                gc_mask[-4:, :] = cv2.GC_BGD
                gc_mask[:, 0:4] = cv2.GC_BGD
                gc_mask[:, -4:] = cv2.GC_BGD
                central = np.zeros((rh, rw), dtype=bool)
                central[int(rh * 0.06) : int(rh * 0.94), int(rw * 0.12) : int(rw * 0.88)] = True
                gc_mask[central & ((dist_bg > 50) | (sat > 42))] = cv2.GC_FGD
                gc_mask[central & (dist_bg > 26) & (gc_mask != cv2.GC_FGD)] = cv2.GC_PR_FGD
                bgd_m = np.zeros((1, 65), np.float64)
                fgd_m = np.zeros((1, 65), np.float64)
                if np.any(gc_mask == cv2.GC_FGD) and np.any(gc_mask == cv2.GC_BGD):
                    cv2.grabCut(rgb, gc_mask, None, bgd_m, fgd_m, 3, cv2.GC_INIT_WITH_MASK)
                    fg_mask = np.where((gc_mask == cv2.GC_FGD) | (gc_mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
                else:
                    fg_mask = (dist_bg > 26).astype(np.uint8) * 255

            fg_sat = sat[fg_mask > 0]
            if len(fg_sat) > 100 and np.percentile(fg_sat, 60) > 40:
                row_widths = np.sum(fg_mask > 127, axis=1)
                upper_mid_w = float(np.max(row_widths[int(rh * 0.22) : int(rh * 0.45)])) if rh > 40 else rw
                if upper_mid_w > rw * 0.28:
                    for y in range(int(rh * 0.04), int(rh * 0.30)):
                        if row_widths[y] > upper_mid_w * 0.42:
                            if y > int(rh * 0.05):
                                fg_mask[:y, :] = 0
                            break
                mannequin_zone = np.zeros((rh, rw), dtype=bool)
                mannequin_zone[: int(rh * 0.28), int(rw * 0.16) : int(rw * 0.84)] = True
                mannequin_zone[int(rh * 0.93) :, :] = True
                fg_mask[mannequin_zone & (sat < 48) & (val > 140)] = 0
                fg_mask[int(rh * 0.935) :, :] = 0

            pil_out = Image.fromarray(np.dstack([rgb, fg_mask]), mode="RGBA")
            bbox = pil_out.getbbox()
            return pil_out.crop(bbox) if bbox else pil_out
        except Exception:
            pass

    # Pure-Pillow border flood-fill fallback
    rgba = garment_img.convert("RGBA")
    gw, gh = rgba.size
    work_w, work_h = min(180, gw), min(220, gh)
    small = rgba.resize((work_w, work_h), Image.Resampling.BILINEAR)
    sp = small.load()
    seeds = [(x, 0) for x in range(0, work_w, 4)] + [(0, y) for y in range(0, work_h, 4)] + [(work_w - 1, y) for y in range(0, work_h, 4)]
    bg_mask = [[False] * work_w for _ in range(work_h)]
    q = deque()
    for sx, sy in seeds:
        r, g, b, a = sp[sx, sy]
        if a < 40 or max(r, g, b) > 160:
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
                sat = max(nc[0], nc[1], nc[2]) - min(nc[0], nc[1], nc[2])
                if nc[3] < 40 or (sat < 42 and color_dist(cur_col, nc) < 40):
                    bg_mask[ny][nx] = True
                    q.append((nx, ny))

    alpha_small = Image.new("L", (work_w, work_h), 255)
    ap = alpha_small.load()
    for y in range(work_h):
        for x in range(work_w):
            if bg_mask[y][x]:
                ap[x, y] = 0
    alpha_full = alpha_small.resize((gw, gh), Image.Resampling.BILINEAR).filter(ImageFilter.GaussianBlur(radius=1.2))
    orig_alpha = rgba.split()[3]
    merged = Image.new("L", (gw, gh), 0)
    merged.paste(alpha_full, (0, 0), orig_alpha)
    rgba.putalpha(merged)
    bbox = rgba.getbbox()
    return rgba.crop(bbox) if bbox else rgba


def _prepare_garment_conditioning(garment_img: Image.Image) -> bytes:
    """Condition saree/garment onto a clean 768x1024 white studio canvas for diffusion."""
    cutout = _extract_clean_garment_cutout(garment_img)
    studio = Image.new("RGB", (768, 1024), (255, 255, 255))
    cutout.thumbnail((690, 950), Image.Resampling.LANCZOS)
    studio.paste(cutout, ((768 - cutout.width) // 2, (1024 - cutout.height) // 2), cutout)
    buf = io.BytesIO()
    studio.save(buf, format="JPEG", quality=94)
    return buf.getvalue()


def _prepare_person_and_saree_masks(
    person_img: Image.Image,
    body_landmarks: dict | None,
    clothes_mask_base64: str | None = None,
    segmentation_mask_base64: str | None = None,
    garment_category: str = "Saree",
) -> tuple[bytes, bytes, bytes, bytes]:
    """
    Preprocess customer image & build pose/segmentation-guided saree inpaint masks:
      Returns `(person_jpeg_bytes, binary_mask_png_bytes, rgba_layer_png_bytes, composite_jpeg_bytes)`.
    """
    rgb_person = person_img.convert("RGB")
    # Normalize extreme resolutions cleanly to <= 1024px while keeping exact aspect ratio
    rgb_person.thumbnail((1024, 1024), Image.Resampling.LANCZOS)
    w, h = rgb_person.size
    geom = _resolve_body_geometry(rgb_person, body_landmarks)

    p_buf = io.BytesIO()
    rgb_person.save(p_buf, format="JPEG", quality=93)
    person_bytes = p_buf.getvalue()

    is_saree = "saree" in (garment_category or "Saree").lower() or "dress" in (garment_category or "").lower()
    lx, rx = geom["left_x"], geom["right_x"]
    cx = geom["center_x"]
    sw = max(60, rx - lx)
    sy = geom["shoulder_y"]
    wy = geom["waist_y"]
    hem_y = geom["hem_y"] if is_saree else min(h - 4, wy + int((wy - sy) * 0.65))
    neck_y = geom["neck_y"]

    # Base binary mask (255 = inpaint saree region, 0 = keep face/hair/hands/background)
    mask_l = Image.new("L", (w, h), 0)
    draw_l = ImageDraw.Draw(mask_l)

    pad_sh = int(sw * 0.24)
    pad_hip = int(sw * 0.42)
    poly = [
        (max(0, lx - pad_sh), max(0, sy - int(sw * 0.06))),
        (cx - int(sw * 0.14), max(0, neck_y)),
        (cx + int(sw * 0.14), max(0, neck_y)),
        (min(w - 1, rx + pad_sh), max(0, sy - int(sw * 0.06))),
        (min(w - 1, cx + int(sw * 0.65) + pad_hip // 2), hem_y),
        (max(0, cx - int(sw * 0.65) - pad_hip // 2), hem_y),
    ]
    draw_l.polygon(poly, fill=255)

    # Expand with MediaPipe clothes segmentation (Class 4) if provided so any loose clothing is covered
    if clothes_mask_base64:
        try:
            c_img = _decode_base64_image(clothes_mask_base64).convert("L").resize((w, h), Image.Resampling.BILINEAR)
            c_img = c_img.filter(ImageFilter.MaxFilter(size=15))
            mask_l = Image.composite(Image.new("L", (w, h), 255), mask_l, c_img.point(lambda p: 255 if p > 80 else 0))
            c_img.close()
        except Exception:
            pass

    # Strictly preserve head, face, neck & hair
    fx, fy, fw, fh = geom["face_box"]
    draw_l.ellipse(
        [fx - int(fw * 0.42), fy - int(fh * 0.55), fx + int(fw * 1.42), fy + int(fh * 1.04)],
        fill=0,
    )

    # Preserve MediaPipe hair (1), face (3), accessories (5) & forearms/hands (2 below elbow/wrist)
    if segmentation_mask_base64:
        try:
            s_img = _decode_base64_image(segmentation_mask_base64).convert("L").resize((w, h), Image.Resampling.NEAREST)
            # Class 1=hair, 3=face, 5=accessories
            keep_head = s_img.point(lambda p: 255 if p in (1, 3, 5) else 0)
            mask_l.paste(0, (0, 0), keep_head)

            # Forearm/hand preservation near wrist/elbow keypoints
            arms = geom.get("arms") or {}
            if arms:
                skin = s_img.point(lambda p: 255 if p == 2 else 0)
                arm_roi = Image.new("L", (w, h), 0)
                ad = ImageDraw.Draw(arm_roi)
                rad = max(24, int(sw * 0.19))
                for key in ("left_wrist", "right_wrist", "left_elbow", "right_elbow"):
                    if key in arms:
                        ax, ay = arms[key]
                        if ay > sy + int(fh * 0.3):
                            ad.ellipse([ax - rad, ay - rad, ax + rad, ay + rad], fill=255)
                # Keep skin pixels inside arm ROI unmasked
                arm_keep = Image.composite(skin, Image.new("L", (w, h), 0), arm_roi)
                mask_l.paste(0, (0, 0), arm_keep)
            s_img.close()
        except Exception:
            pass

    mask_l = mask_l.filter(ImageFilter.GaussianBlur(radius=3))
    bin_buf = io.BytesIO()
    mask_l.save(bin_buf, format="PNG")

    # Build Gradio ImageEditor RGBA layer (opaque white inside mask, transparent outside)
    rgba_layer = Image.new("RGBA", (w, h), (255, 255, 255, 0))
    rgba_layer.putalpha(mask_l)
    layer_buf = io.BytesIO()
    rgba_layer.save(layer_buf, format="PNG")

    comp = rgb_person.convert("RGBA")
    comp.alpha_composite(rgba_layer)
    comp_buf = io.BytesIO()
    comp.convert("RGB").save(comp_buf, format="JPEG", quality=92)

    return person_bytes, bin_buf.getvalue(), layer_buf.getvalue(), comp_buf.getvalue()


# ==================== DIFFUSION VTON PROVIDERS ====================

def _try_local_catvton(
    person_bytes: bytes,
    garment_bytes: bytes,
    mask_bytes: bytes,
) -> str | None:
    """
    Run local CUDA FP16 CatVTON (`diffusers`) when NVIDIA GPU + local weights are configured.
    Requires `CATVTON_MODEL_PATH`, CUDA PyTorch, and `diffusers`.
    """
    model_dir = os.environ.get("CATVTON_MODEL_PATH", "").strip()
    if not model_dir or not os.path.isdir(model_dir):
        return None
    try:
        import torch
        from diffusers import AutoPipelineForInpainting
    except ImportError:
        return None
    if not torch.cuda.is_available():
        return None

    pipe = AutoPipelineForInpainting.from_pretrained(model_dir, torch_dtype=torch.float16).to("cuda")
    pipe.enable_attention_slicing()
    pipe.enable_vae_slicing()

    p_img = Image.open(io.BytesIO(person_bytes)).convert("RGB").resize((512, 768))
    g_img = Image.open(io.BytesIO(garment_bytes)).convert("RGB").resize((512, 768))
    m_img = Image.open(io.BytesIO(mask_bytes)).convert("L").resize((512, 768))

    out = pipe(
        prompt="Person wearing the exact traditional Indian silk saree with pleats and zari border",
        image=p_img,
        mask_image=m_img,
        ip_adapter_image=g_img,
        num_inference_steps=28,
        guidance_scale=3.5,
    ).images[0]
    return _encode_image_base64(out, fmt="JPEG")


def submit_hf_idm_vton_job(
    person_bytes: bytes,
    garment_bytes: bytes,
    layer_bytes: bytes,
    composite_bytes: bytes,
    prompt: str,
    hf_token: str = "",
    session: requests.Session | None = None,
) -> dict:
    """Upload conditioned images & submit async job to `yisol/IDM-VTON` Gradio diffusion space."""
    sess = session or requests.Session()
    headers = {"Authorization": f"Bearer {hf_token}"} if hf_token else {}
    up1 = sess.post(f"{HF_IDM_VTON_BASE}/upload", headers=headers, files={"files": ("person.jpg", person_bytes, "image/jpeg")}, timeout=12)
    up2 = sess.post(f"{HF_IDM_VTON_BASE}/upload", headers=headers, files={"files": ("garment.jpg", garment_bytes, "image/jpeg")}, timeout=12)
    if not (up1.ok and up2.ok):
        raise RuntimeError(f"HF IDM-VTON upload failed ({up1.status_code}/{up2.status_code})")
    p1 = up1.json()[0]
    p2 = up2.json()[0]

    editor_dict: dict = {"background": {"path": p1}, "layers": [], "composite": None}
    use_auto_mask = True

    up_l = sess.post(f"{HF_IDM_VTON_BASE}/upload", headers=headers, files={"files": ("mask.png", layer_bytes, "image/png")}, timeout=12)
    up_c = sess.post(f"{HF_IDM_VTON_BASE}/upload", headers=headers, files={"files": ("comp.jpg", composite_bytes, "image/jpeg")}, timeout=12)
    if up_l.ok and up_c.ok:
        editor_dict = {
            "background": {"path": p1},
            "layers": [{"path": up_l.json()[0]}],
            "composite": {"path": up_c.json()[0]},
        }
        use_auto_mask = False

    call = sess.post(
        f"{HF_IDM_VTON_BASE}/call/tryon",
        headers=headers,
        json={
            "data": [
                editor_dict,
                {"path": p2},
                prompt[:260],
                use_auto_mask,
                False,
                28,
                42,
            ]
        },
        timeout=15,
    )
    if not call.ok:
        raise RuntimeError(f"HF IDM-VTON queue submission failed ({call.status_code})")
    event_id = call.json().get("event_id")
    if not event_id:
        raise RuntimeError("HF IDM-VTON did not return an event_id")

    return {
        "event_id": event_id,
        "sse_url": f"{HF_IDM_VTON_BASE}/call/tryon/{event_id}",
        "file_base": f"{HF_IDM_VTON_BASE}/file=",
        "use_auto_mask": use_auto_mask,
    }


def _try_hf_idm_vton_sync(
    person_bytes: bytes,
    garment_bytes: bytes,
    layer_bytes: bytes,
    composite_bytes: bytes,
    prompt: str,
    hf_token: str = "",
) -> str | None:
    """Submit and wait for `yisol/IDM-VTON` diffusion output over SSE using one sticky Session."""
    sess = requests.Session()
    headers = {"Authorization": f"Bearer {hf_token}"} if hf_token else {}
    job = submit_hf_idm_vton_job(
        person_bytes, garment_bytes, layer_bytes, composite_bytes, prompt, hf_token=hf_token, session=sess
    )
    sse = sess.get(job["sse_url"], headers=headers, stream=True, timeout=80)
    if not sse.ok:
        raise RuntimeError(f"HF IDM-VTON SSE stream error ({sse.status_code})")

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
                    img_url = f"{HF_IDM_VTON_BASE}/file={first['path']}"
                if img_url:
                    return fetch_hf_result_as_base64(img_url, hf_token=hf_token, session=sess)
            break
        elif line.startswith("data:") and event_name == "error":
            err_detail = line.split(":", 1)[1].strip()
            raise RuntimeError(f"HF IDM-VTON Space error: {err_detail}")
    return None


def fetch_hf_result_as_base64(img_url: str, hf_token: str = "", session: requests.Session | None = None) -> str:
    """Fetch generated image from whitelisted HF Space URL into RAM base64 data URI."""
    if not img_url.startswith(HF_IDM_VTON_BASE):
        raise ValueError("Untrusted image result URL.")
    sess = session or requests.Session()
    headers = {"Authorization": f"Bearer {hf_token}"} if hf_token else {}
    img_res = sess.get(img_url, headers=headers, timeout=20)
    if not img_res.ok:
        raise RuntimeError(f"Failed to download generated result ({img_res.status_code})")
    img = Image.open(io.BytesIO(img_res.content)).convert("RGB")
    out = _encode_image_base64(img, fmt="JPEG")
    img.close()
    return out


def _try_gemini_two_image_vton(
    person_bytes: bytes,
    garment_bytes: bytes,
    prompt: str,
    api_key: str,
) -> str | None:
    model = os.environ.get("GEMINI_IMAGE_MODEL", "gemini-2.5-flash-image")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    parts = [
        {"text": prompt},
        {"inline_data": {"mime_type": "image/jpeg", "data": base64.b64encode(person_bytes).decode("ascii")}},
        {"inline_data": {"mime_type": "image/jpeg", "data": base64.b64encode(garment_bytes).decode("ascii")}},
    ]
    resp = requests.post(
        url,
        json={"contents": [{"parts": parts}], "generationConfig": {"responseModalities": ["TEXT", "IMAGE"]}},
        timeout=35,
    )
    if not resp.ok:
        raise RuntimeError(f"Gemini API error ({resp.status_code})")
    for cand in resp.json().get("candidates", []):
        for part in cand.get("content", {}).get("parts", []):
            inline = part.get("inlineData") or part.get("inline_data")
            if inline and inline.get("data"):
                mime = inline.get("mimeType") or inline.get("mime_type") or "image/png"
                return f"data:{mime};base64,{inline['data']}"
    return None


def _try_replicate_idm_vton(
    person_bytes: bytes,
    garment_bytes: bytes,
    prompt: str,
    token: str,
    category: str = "Saree",
) -> str | None:
    person_b64 = "data:image/jpeg;base64," + base64.b64encode(person_bytes).decode("ascii")
    garment_b64 = "data:image/jpeg;base64," + base64.b64encode(garment_bytes).decode("ascii")
    version = os.environ.get(
        "REPLICATE_IDM_VTON_VERSION",
        "c871bb9b046607b680449ecbae55fd8c6d945e0a1948644bf2361b3d021d3ff4",
    )
    resp = requests.post(
        "https://api.replicate.com/v1/predictions",
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json", "Prefer": "wait=45"},
        json={
            "version": version,
            "input": {
                "human_img": person_b64,
                "garm_img": garment_b64,
                "garment_des": prompt[:300],
                "category": "dresses" if "dress" in category.lower() or "saree" in category.lower() else "upper_body",
            },
        },
        timeout=50,
    )
    if not resp.ok:
        raise RuntimeError(f"Replicate API error ({resp.status_code})")
    output = resp.json().get("output")
    out_url = output[0] if isinstance(output, list) and output else (output if isinstance(output, str) else None)
    if out_url:
        img_res = requests.get(out_url, timeout=15)
        if img_res.ok:
            return "data:image/jpeg;base64," + base64.b64encode(img_res.content).decode("ascii")
    return None


def _try_fal_vton(person_bytes: bytes, garment_bytes: bytes, fal_key: str, category: str = "Saree") -> str | None:
    person_b64 = "data:image/jpeg;base64," + base64.b64encode(person_bytes).decode("ascii")
    garment_b64 = "data:image/jpeg;base64," + base64.b64encode(garment_bytes).decode("ascii")
    resp = requests.post(
        "https://fal.run/fal-ai/fashn/tryon/v1.5",
        headers={"Authorization": f"Key {fal_key}", "Content-Type": "application/json"},
        json={
            "model_image": person_b64,
            "garment_image": garment_b64,
            "category": "one-pieces" if "saree" in category.lower() or "dress" in category.lower() else "tops",
            "mode": "balanced",
        },
        timeout=50,
    )
    if not resp.ok:
        raise RuntimeError(f"Fal API error ({resp.status_code})")
    imgs = resp.json().get("images") or []
    if imgs and isinstance(imgs[0], dict) and imgs[0].get("url"):
        img_res = requests.get(imgs[0]["url"], timeout=15)
        if img_res.ok:
            return "data:image/jpeg;base64," + base64.b64encode(img_res.content).decode("ascii")
    return None


def prepare_diffusion_inputs(
    image_base64: str,
    item: dict,
    garment_image_base64: str | None = None,
    garment_category: str = "Saree",
    body_landmarks: dict | None = None,
    clothes_mask_base64: str | None = None,
    segmentation_mask_base64: str | None = None,
) -> dict:
    """Shared preprocessing for both catalogue sarees & uploaded sarees."""
    person_img = _decode_base64_image(image_base64)
    garment_img = _load_garment_image(garment_image_base64, item)
    if garment_img is None:
        raise VTONUnavailableError("Selected saree or uploaded garment image could not be loaded.")

    person_bytes, mask_bytes, layer_bytes, composite_bytes = _prepare_person_and_saree_masks(
        person_img,
        body_landmarks=body_landmarks,
        clothes_mask_base64=clothes_mask_base64,
        segmentation_mask_base64=segmentation_mask_base64,
        garment_category=garment_category,
    )
    garment_bytes = _prepare_garment_conditioning(garment_img)
    prompt = build_saree_drape_prompt(item, garment_category=garment_category)

    person_img.close()
    garment_img.close()
    return {
        "person_bytes": person_bytes,
        "garment_bytes": garment_bytes,
        "mask_bytes": mask_bytes,
        "layer_bytes": layer_bytes,
        "composite_bytes": composite_bytes,
        "prompt": prompt,
    }


def start_virtual_tryon_job(
    image_base64: str,
    item: dict,
    garment_image_base64: str | None = None,
    garment_category: str = "Saree",
    body_landmarks: dict | None = None,
    clothes_mask_base64: str | None = None,
    segmentation_mask_base64: str | None = None,
    client_hf_handoff: bool | None = None,
) -> dict:
    """
    Unified diffusion Virtual Try-On entrypoint:
      - Runs synchronous providers (`local_catvton`, `replicate`, `fal`, `gemini`) when configured.
      - For `hf_idm_vton`:
          * On Vercel / `client_hf_handoff=True`, returns the preprocessed person, conditioned
            garment, and saree RGBA inpaint masks (`status: "client_hf_submit"`) so the browser
            submits & streams `yisol-idm-vton.hf.space` inside a single sticky browser session
            (eliminating serverless timeouts and multi-replica 404 session mismatches).
          * Locally (`client_hf_handoff=False`), runs `_try_hf_idm_vton_sync` directly via one
            `requests.Session()` and returns `status: "completed"`.
    """
    t0 = time.perf_counter()
    prep = prepare_diffusion_inputs(
        image_base64,
        item,
        garment_image_base64=garment_image_base64,
        garment_category=garment_category,
        body_landmarks=body_landmarks,
        clothes_mask_base64=clothes_mask_base64,
        segmentation_mask_base64=segmentation_mask_base64,
    )

    provider_pref = (os.environ.get("VTON_PROVIDER") or "auto").lower().strip()
    warnings: list[str] = []
    caps = get_vton_capabilities()

    replicate_token = os.environ.get("REPLICATE_API_TOKEN", "").strip()
    fal_key = os.environ.get("FAL_KEY", "").strip()
    gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()
    hf_token = os.environ.get("HF_TOKEN", "").strip()

    # Check fast synchronous providers first
    sync_out = None
    sync_provider = None

    if provider_pref in ("auto", "local_catvton") and caps["local_catvton"]:
        try:
            sync_out = _try_local_catvton(prep["person_bytes"], prep["garment_bytes"], prep["mask_bytes"])
            if sync_out:
                sync_provider = "local_catvton"
        except Exception as exc:
            warnings.append(f"local_catvton failed: {exc}")

    if not sync_out and provider_pref in ("auto", "replicate") and replicate_token:
        try:
            sync_out = _try_replicate_idm_vton(
                prep["person_bytes"], prep["garment_bytes"], prep["prompt"], replicate_token, category=garment_category
            )
            if sync_out:
                sync_provider = "replicate_idm_vton"
        except Exception as exc:
            warnings.append(f"Replicate IDM-VTON failed: {exc}")

    if not sync_out and provider_pref in ("auto", "fal") and fal_key:
        try:
            sync_out = _try_fal_vton(prep["person_bytes"], prep["garment_bytes"], fal_key, category=garment_category)
            if sync_out:
                sync_provider = "fal_fashn_tryon"
        except Exception as exc:
            warnings.append(f"Fal VTON failed: {exc}")

    if not sync_out and provider_pref in ("auto", "gemini") and gemini_key:
        try:
            sync_out = _try_gemini_two_image_vton(prep["person_bytes"], prep["garment_bytes"], prep["prompt"], gemini_key)
            if sync_out:
                sync_provider = "gemini_two_image_vton"
        except Exception as exc:
            warnings.append(f"Gemini VTON failed: {exc}")

    if sync_out:
        return {
            "status": "completed",
            "preview_image_base64": sync_out,
            "prompt_used": prep["prompt"],
            "provider": sync_provider,
            "mode": "diffusion",
            "warnings": warnings,
            "latency_ms": int((time.perf_counter() - t0) * 1000),
        }

    # HF IDM-VTON diffusion tier
    if provider_pref in ("auto", "hf_space", "hf_idm_vton"):
        use_handoff = bool(os.environ.get("VERCEL")) if client_hf_handoff is None else bool(client_hf_handoff)
        if use_handoff:
            return {
                "status": "client_hf_submit",
                "hf_base": HF_IDM_VTON_BASE,
                "person_b64": base64.b64encode(prep["person_bytes"]).decode("ascii"),
                "garment_b64": base64.b64encode(prep["garment_bytes"]).decode("ascii"),
                "layer_b64": base64.b64encode(prep["layer_bytes"]).decode("ascii"),
                "composite_b64": base64.b64encode(prep["composite_bytes"]).decode("ascii"),
                "prompt_used": prep["prompt"],
                "provider": "hf_idm_vton",
                "mode": "diffusion",
                "warnings": warnings,
                "latency_ms": int((time.perf_counter() - t0) * 1000),
            }
        try:
            sync_hf = _try_hf_idm_vton_sync(
                prep["person_bytes"],
                prep["garment_bytes"],
                prep["layer_bytes"],
                prep["composite_bytes"],
                prep["prompt"],
                hf_token=hf_token,
            )
            if sync_hf:
                return {
                    "status": "completed",
                    "preview_image_base64": sync_hf,
                    "prompt_used": prep["prompt"],
                    "provider": "hf_idm_vton",
                    "mode": "diffusion",
                    "warnings": warnings,
                    "latency_ms": int((time.perf_counter() - t0) * 1000),
                }
        except Exception as exc:
            warnings.append(f"HF IDM-VTON unavailable: {exc}")

    raise VTONUnavailableError(
        "No diffusion virtual try-on model could complete right now. "
        "Configure REPLICATE_API_TOKEN, FAL_KEY, GEMINI_API_KEY, HF_TOKEN, or local CUDA CatVTON.",
        warnings=warnings,
        capabilities=caps,
    )


def run_virtual_tryon(
    image_base64: str,
    item: dict,
    garment_image_base64: str | None = None,
    garment_category: str = "Saree",
    body_landmarks: dict | None = None,
    clothes_mask_base64: str | None = None,
    arm_mask_base64: str | None = None,
    segmentation_mask_base64: str | None = None,
) -> dict:
    """
    Execute diffusion-based Virtual Try-On synchronously strictly in memory.
    Never returns fake image overlays; raises `VTONUnavailableError` if no diffusion
    model succeeds.
    """
    t0 = time.perf_counter()
    prep = prepare_diffusion_inputs(
        image_base64,
        item,
        garment_image_base64=garment_image_base64,
        garment_category=garment_category,
        body_landmarks=body_landmarks,
        clothes_mask_base64=clothes_mask_base64,
        segmentation_mask_base64=segmentation_mask_base64,
    )

    provider_pref = (os.environ.get("VTON_PROVIDER") or "auto").lower().strip()
    warnings: list[str] = []
    caps = get_vton_capabilities()

    replicate_token = os.environ.get("REPLICATE_API_TOKEN", "").strip()
    fal_key = os.environ.get("FAL_KEY", "").strip()
    gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()
    hf_token = os.environ.get("HF_TOKEN", "").strip()

    preview_b64 = None
    used_provider = None

    if provider_pref in ("auto", "local_catvton") and caps["local_catvton"]:
        try:
            preview_b64 = _try_local_catvton(prep["person_bytes"], prep["garment_bytes"], prep["mask_bytes"])
            if preview_b64:
                used_provider = "local_catvton"
        except Exception as exc:
            warnings.append(f"local_catvton failed: {exc}")

    if not preview_b64 and provider_pref in ("auto", "replicate"):
        if replicate_token:
            try:
                preview_b64 = _try_replicate_idm_vton(
                    prep["person_bytes"], prep["garment_bytes"], prep["prompt"], replicate_token, category=garment_category
                )
                if preview_b64:
                    used_provider = "replicate_idm_vton"
            except Exception as exc:
                warnings.append(f"Replicate IDM-VTON failed: {exc}")
        elif provider_pref == "replicate":
            warnings.append("REPLICATE_API_TOKEN is not configured.")

    if not preview_b64 and provider_pref in ("auto", "fal"):
        if fal_key:
            try:
                preview_b64 = _try_fal_vton(prep["person_bytes"], prep["garment_bytes"], fal_key, category=garment_category)
                if preview_b64:
                    used_provider = "fal_fashn_tryon"
            except Exception as exc:
                warnings.append(f"Fal VTON failed: {exc}")
        elif provider_pref == "fal":
            warnings.append("FAL_KEY is not configured.")

    if not preview_b64 and provider_pref in ("auto", "gemini"):
        if gemini_key:
            try:
                preview_b64 = _try_gemini_two_image_vton(prep["person_bytes"], prep["garment_bytes"], prep["prompt"], gemini_key)
                if preview_b64:
                    used_provider = "gemini_two_image_vton"
            except Exception as exc:
                warnings.append(f"Gemini VTON failed: {exc}")
        elif provider_pref == "gemini":
            warnings.append("GEMINI_API_KEY is not configured.")

    if not preview_b64 and provider_pref in ("auto", "hf_space", "hf_idm_vton"):
        try:
            preview_b64 = _try_hf_idm_vton_sync(
                prep["person_bytes"],
                prep["garment_bytes"],
                prep["layer_bytes"],
                prep["composite_bytes"],
                prep["prompt"],
                hf_token=hf_token,
            )
            if preview_b64:
                used_provider = "hf_idm_vton"
        except Exception as exc:
            warnings.append(f"HF IDM-VTON failed: {exc}")

    if not preview_b64 or not used_provider:
        raise VTONUnavailableError(
            "Virtual saree try-on requires a live diffusion VTON model, and all configured diffusion providers failed or are unavailable.",
            warnings=warnings,
            capabilities=caps,
        )

    return {
        "preview_image_base64": preview_b64,
        "prompt_used": prep["prompt"],
        "provider": used_provider,
        "mode": "diffusion",
        "warnings": warnings,
        "latency_ms": int((time.perf_counter() - t0) * 1000),
    }
