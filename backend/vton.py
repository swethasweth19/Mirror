"""
Drape-Aware, Pose-Warped & Face-Preserving Virtual Saree Try-On Engine for VOX AI.

Architecture & Design:
  - Privacy-by-Design: Processes all customer frames strictly in RAM (`io.BytesIO` /
    NumPy arrays); customer photos are never written to disk.
  - Local CV Saree Draping Engine (`cv_saree_drape`, <1s, zero external cost):
      1. Garment Segmentation: OpenCV GrabCut + studio/mannequin removal to isolate
         pure garment fabric (body, ornate border, pallu) without erasing ivory/pastel hues.
      2. Human Pose & Body Alignment: Uses 33 MediaPipe Pose landmarks + multi-class
         segmentation masks from browser (or OpenCV Haar + body silhouette fallback).
      3. Non-Rigid Garment Deformation:
           - Draped Sarees/Garments: 4x5 anatomical body mesh + piecewise-triangle
             affine warping from garment keypoints to customer shoulder/waist/hip/hem.
           - Flat/Folded Saree Swatches: 3-zone Nivi saree construction (fitted blouse,
             sinusoidal pleated lower skirt with bottom zari border, and curved diagonal
             left-shoulder pallu with dual borders).
      4. Photometric Lighting & Identity Lock: Lab-space torso illumination transfer,
         forearm/hand occlusion restoration, and exact head/face/hair/background preservation.
  - Optional Generative Diffusion Tiers (with Saree-Shaped Inpaint Mask):
      - `local_catvton`: CUDA FP16 CatVTON (requires NVIDIA GPU + diffusers + weights)
      - `replicate`: `cuuupid/idm-vton` (requires `REPLICATE_API_TOKEN`)
      - `fal`: `fal-ai/fashn/tryon/v1.5` (requires `FAL_KEY`)
      - `gemini`: Multimodal garment transfer (requires `GEMINI_API_KEY`)
      - `hf_space`: `yisol/IDM-VTON` Gradio Space (requires `HF_TOKEN` or explicit pref)
"""

from __future__ import annotations

import base64
import io
import json
import math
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
    cv2 = None  # type: ignore
    np = None  # type: ignore

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRONTEND_DIR = os.path.join(BASE_DIR, "frontend")


def get_vton_capabilities() -> dict:
    """Report truthfully which VTON backends can run with current hardware & env keys."""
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
    local_catvton_ready = bool(cuda_ok and has_diffusers and (not catvton_dir or os.path.isdir(catvton_dir)))

    return {
        "cv_saree_drape": HAS_CV2,
        "local_catvton": local_catvton_ready,
        "cuda_available": cuda_ok,
        "gpu_name": gpu_name,
        "has_diffusers": has_diffusers,
        "replicate": bool(os.environ.get("REPLICATE_API_TOKEN", "").strip()),
        "fal": bool(os.environ.get("FAL_KEY", "").strip()),
        "gemini": bool(os.environ.get("GEMINI_API_KEY", "").strip()),
        "hf_space": bool(os.environ.get("HF_TOKEN", "").strip()),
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
            or f"authentic {weave} saree ({name}, {color}) with crisp vertical Nivi front pleats, "
            "matching fitted blouse, continuous woven zari border, and neat pleated pallu draped diagonally over the left shoulder"
        )
    else:
        detail = base_drape or f"{cat} ({name}, {color}) preserving the exact fabric weave, pattern, and silhouette"

    return (
        f"Full-body photorealistic virtual try-on of the person from Image 1 wearing the exact "
        f"garment shown in Image 2 ({detail}). Strictly preserve the person's exact face, expression, "
        "hair, skin tone, hands, pose, and room background from Image 1 unchanged."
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


def _load_garment_image(garment_image_base64: str | None, item: dict | None) -> tuple[Image.Image | None, bytes | None]:
    """Load garment image from base64, local /assets/... file, or http(s) URL."""
    src = garment_image_base64 or ((item or {}).get("image_url") or "").strip()
    if not src:
        return None, None

    img = None
    try:
        if src.startswith("data:image/") or (len(src) > 256 and not src.startswith(("/", "http"))):
            img = _decode_base64_image(src)
        elif src.startswith("/"):
            local_path = os.path.normpath(os.path.join(FRONTEND_DIR, src.lstrip("/")))
            if local_path.startswith(FRONTEND_DIR) and os.path.isfile(local_path):
                img = Image.open(local_path).convert("RGBA")
        elif src.startswith(("http://", "https://")):
            resp = requests.get(src, timeout=6)
            if resp.ok:
                img = Image.open(io.BytesIO(resp.content)).convert("RGBA")
    except Exception:
        img = None

    if img is None:
        return None, None

    g_buf = io.BytesIO()
    img.convert("RGB").save(g_buf, format="JPEG", quality=92)
    return img, g_buf.getvalue()


def _hex_to_rgb(hex_str: str | None, fallback: tuple[int, int, int] = (155, 27, 48)) -> tuple[int, int, int]:
    h = (hex_str or "").lstrip("#")
    if len(h) == 6:
        try:
            return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))
        except ValueError:
            pass
    return fallback


# ==================== POSE & BODY ANATOMY RESOLUTION ====================

def _resolve_body_geometry(person_img: Image.Image, body_landmarks: dict | None) -> dict:
    """Resolve full anatomical keypoints for saree draping, arm occlusion & face locking."""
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
            waist_y = max(sy + int((h - sy) * 0.24), min(h - 20, waist_y))

            hips = body_landmarks.get("hips") or {}
            hip_lx = int(hips.get("left_x", max(0.03, (lx / w) - 0.02)) * w) if hips else max(6, lx - int((rx - lx) * 0.05))
            hip_rx = int(hips.get("right_x", min(0.97, (rx / w) + 0.02)) * w) if hips else min(w - 6, rx + int((rx - lx) * 0.05))

            ankles = body_landmarks.get("ankles") or {}
            torso_h = max(45, waist_y - sy)
            if ankles and ankles.get("y") and 0.65 <= ankles["y"] <= 1.05:
                virtual_hem_y = int(max(waist_y + 40, ankles["y"] * h))
            else:
                # True anatomical skirt length (~1.85x torso height); may extend below frame in half-body webcam views
                virtual_hem_y = waist_y + int(torso_h * 1.85)
            hem_y = min(h - 2, virtual_hem_y)

            neck_y = min(sy - 2, max(fy + fh - 4, int(fy + fh * 0.96)))
            if body_landmarks.get("neck_y"):
                neck_y = int(max(fy + fh * 0.72, min(sy, body_landmarks["neck_y"] * h)))

            wrists = []
            for key in ("left_wrist", "right_wrist", "left_elbow", "right_elbow"):
                pt = body_landmarks.get(key)
                if isinstance(pt, dict) and "x" in pt and "y" in pt:
                    wrists.append((int(pt["x"] * w), int(pt["y"] * h)))

            return {
                "face_box": (fx, fy, fw, fh),
                "neck_y": neck_y,
                "left_x": lx,
                "right_x": rx,
                "shoulder_y": sy,
                "left_sy": int(sh.get("left_y", sh["y"]) * h),
                "right_sy": int(sh.get("right_y", sh["y"]) * h),
                "waist_y": waist_y,
                "hip_lx": min(hip_lx, hip_rx - 30),
                "hip_rx": max(hip_rx, hip_lx + 30),
                "hem_y": hem_y,
                "virtual_hem_y": virtual_hem_y,
                "center_x": (lx + rx) // 2,
                "arm_points": wrists,
                "pose_source": "mediapipe_landmarks",
            }

    # OpenCV Haar cascade fallback for direct API calls without browser landmarks
    fx, fy, fw, fh = int(w * 0.38), int(h * 0.08), int(w * 0.24), int(h * 0.20)
    if HAS_CV2:
        try:
            rgb = np.array(person_img.convert("RGB"))
            gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
            cascade_path = os.path.join(cv2.data.haarcascades, "haarcascade_frontalface_default.xml")
            if os.path.exists(cascade_path):
                face_cascade = cv2.CascadeClassifier(cascade_path)
                faces = face_cascade.detectMultiScale(gray, scaleFactor=1.12, minNeighbors=5, minSize=(36, 36))
                if len(faces) > 0:
                    bx, by, bw, bh = max(faces, key=lambda b: b[2] * b[3])
                    fx, fy, fw, fh = int(bx), int(by), int(bw), int(bh)
        except Exception:
            pass

    center_x = fx + fw // 2
    neck_y = min(int(h * 0.45), fy + int(fh * 1.05))
    shoulder_y = min(int(h * 0.50), fy + int(fh * 1.28))
    shoulder_half = max(int(w * 0.21), int(fw * 1.38))
    lx = max(10, center_x - shoulder_half)
    rx = min(w - 10, center_x + shoulder_half)
    torso_h = max(int(fw * 2.0), int((h - shoulder_y) * 0.44))
    waist_y = min(h - 20, shoulder_y + torso_h)
    virtual_hem_y = waist_y + int(torso_h * 1.85)
    hem_y = min(h - 2, virtual_hem_y)
    return {
        "face_box": (fx, fy, fw, fh),
        "neck_y": neck_y,
        "left_x": lx,
        "right_x": rx,
        "shoulder_y": shoulder_y,
        "left_sy": shoulder_y,
        "right_sy": shoulder_y,
        "waist_y": waist_y,
        "hip_lx": max(8, lx - int((rx - lx) * 0.06)),
        "hip_rx": min(w - 8, rx + int((rx - lx) * 0.06)),
        "hem_y": hem_y,
        "virtual_hem_y": virtual_hem_y,
        "center_x": center_x,
        "arm_points": [],
        "pose_source": "opencv_haar_fallback",
    }


# ==================== GARMENT SEGMENTATION & SAREE PARSING ====================

def _extract_garment_foreground_cv2(garment_img: Image.Image) -> Image.Image:
    """
    Use border color statistics + OpenCV GrabCut to isolate garments cleanly,
    removing studio backgrounds and neutral mannequin neck/stand artifacts while
    preserving ivory, pastel, gold, and saturated handloom weaves.
    """
    rgba = garment_img.convert("RGBA")
    gw, gh = rgba.size
    max_side = 560
    scale = min(1.0, max_side / max(gw, gh))
    rw, rh = max(32, int(gw * scale)), max(32, int(gh * scale))
    resized = rgba.resize((rw, rh), Image.Resampling.LANCZOS)
    arr = np.array(resized)
    rgb = arr[:, :, :3]
    orig_alpha = arr[:, :, 3]

    # Sample border pixels to estimate studio backdrop color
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

    # Check if outer frame already mostly transparent
    if np.mean(orig_alpha < 30) > 0.15:
        fg_mask = (orig_alpha > 40).astype(np.uint8) * 255
    else:
        gc_mask = np.full((rh, rw), cv2.GC_PR_BGD, dtype=np.uint8)
        # Edge ring + very close to border color -> definite background
        gc_mask[dist_bg < 22] = cv2.GC_BGD
        gc_mask[0:4, :] = cv2.GC_BGD
        gc_mask[-4:, :] = cv2.GC_BGD
        gc_mask[:, 0:4] = cv2.GC_BGD
        gc_mask[:, -4:] = cv2.GC_BGD

        # Strong foreground inside central region: differs significantly from backdrop or is saturated
        central = np.zeros((rh, rw), dtype=bool)
        central[int(rh * 0.08) : int(rh * 0.94), int(rw * 0.14) : int(rw * 0.86)] = True
        gc_mask[central & ((dist_bg > 52) | (sat > 42))] = cv2.GC_FGD
        gc_mask[central & (dist_bg > 28) & (gc_mask != cv2.GC_FGD)] = cv2.GC_PR_FGD

        bgd_model = np.zeros((1, 65), np.float64)
        fgd_model = np.zeros((1, 65), np.float64)
        try:
            if np.any(gc_mask == cv2.GC_FGD) and np.any(gc_mask == cv2.GC_BGD):
                cv2.grabCut(rgb, gc_mask, None, bgd_model, fgd_model, 3, cv2.GC_INIT_WITH_MASK)
                fg_mask = np.where((gc_mask == cv2.GC_FGD) | (gc_mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
            else:
                fg_mask = (dist_bg > 28).astype(np.uint8) * 255
        except Exception:
            fg_mask = (dist_bg > 28).astype(np.uint8) * 255

    # Remove small noise islands; keep largest connected garment region(s)
    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(fg_mask, connectivity=8)
    if num_labels > 1:
        areas = stats[1:, cv2.CC_STAT_AREA]
        max_area = float(np.max(areas)) if len(areas) else 0.0
        keep = np.zeros_like(fg_mask)
        for idx in range(1, num_labels):
            if stats[idx, cv2.CC_STAT_AREA] >= max(60, 0.10 * max_area):
                keep[labels == idx] = 255
        fg_mask = keep

    # Remove light/cream mannequin neck/chest & wooden mannequin pegs/stands
    fg_sat = sat[fg_mask > 0]
    if len(fg_sat) > 100 and np.percentile(fg_sat, 60) > 40:
        # 1) Detect narrow top mannequin neck peg / knob above widest upper garment span
        row_widths = np.sum(fg_mask > 127, axis=1)
        upper_mid_w = float(np.max(row_widths[int(rh * 0.22) : int(rh * 0.45)])) if rh > 40 else rw
        if upper_mid_w > rw * 0.30:
            # Find where top narrow neck transitions into broad shoulders
            shoulder_row = None
            for y in range(int(rh * 0.04), int(rh * 0.30)):
                if row_widths[y] > upper_mid_w * 0.42:
                    shoulder_row = y
                    break
            if shoulder_row is not None and shoulder_row > int(rh * 0.05):
                # Erase narrow mannequin knob/neck above shoulder transition
                fg_mask[:shoulder_row, :] = 0

        # 2) Erase neutral/beige mannequin skin/linen in top 28% chest/neck zone + midriff gap + bottom mannequin block
        mannequin_zone = np.zeros((rh, rw), dtype=bool)
        mannequin_zone[: int(rh * 0.28), int(rw * 0.16) : int(rw * 0.84)] = True
        mannequin_zone[int(rh * 0.28) : int(rh * 0.45), int(rw * 0.30) : int(rw * 0.72)] = True
        mannequin_zone[int(rh * 0.93) :, :] = True
        neutral_mannequin = mannequin_zone & (sat < 48) & (val > 140)
        fg_mask[neutral_mannequin] = 0

        # 3) Erase thin wooden/metal mannequin stand legs / white shadow at bottom 7%
        hem_ref_w = float(np.median(row_widths[int(rh * 0.82) : int(rh * 0.91)])) if rh > 40 else rw
        for y in range(int(rh * 0.92), rh):
            if row_widths[y] < hem_ref_w * 0.62:
                fg_mask[y, :] = 0
        stand_zone = np.zeros((rh, rw), dtype=bool)
        stand_zone[int(rh * 0.93) :, :] = True
        fg_mask[stand_zone & (sat < 75) & ((val < 130) | (val > 205))] = 0

        # Re-keep largest connected garment component after neck/stand cleanup
        n_lbl, lbls, st, _ = cv2.connectedComponentsWithStats((fg_mask > 127).astype(np.uint8), connectivity=8)
        if n_lbl > 1:
            best_lbl = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
            keep_main = np.zeros_like(fg_mask)
            max_a = st[best_lbl, cv2.CC_STAT_AREA]
            for idx in range(1, n_lbl):
                if st[idx, cv2.CC_STAT_AREA] >= max(120, 0.15 * max_a):
                    keep_main[lbls == idx] = fg_mask[lbls == idx]
            fg_mask = keep_main

        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
        fg_mask = cv2.morphologyEx(fg_mask, cv2.MORPH_OPEN, kernel)
        fg_mask = cv2.GaussianBlur(fg_mask, (5, 5), 0)

    out_rgba = np.dstack([rgb, fg_mask])
    pil_out = Image.fromarray(out_rgba, mode="RGBA")
    bbox = pil_out.getbbox()
    if bbox:
        pil_out = pil_out.crop(bbox)
    return pil_out


def _extract_clean_garment_cutout(garment_img: Image.Image) -> Image.Image:
    """Segment garment foreground from backdrop (OpenCV GrabCut primary, PIL BFS fallback)."""
    if HAS_CV2:
        try:
            return _extract_garment_foreground_cv2(garment_img)
        except Exception:
            pass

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
    alpha_full = alpha_small.resize((gw, gh), Image.Resampling.BILINEAR).filter(ImageFilter.GaussianBlur(radius=1.5))
    orig_alpha = rgba.split()[3]
    merged = Image.new("L", (gw, gh), 0)
    merged.paste(alpha_full, (0, 0), orig_alpha)
    rgba.putalpha(merged)
    bbox = rgba.getbbox()
    return rgba.crop(bbox) if bbox else rgba


def _analyze_garment_layout(cutout: Image.Image, item: dict, garment_category: str) -> dict:
    """
    Detect whether cutout is already a draped full-length garment/saree vs flat/folded fabric,
    and extract body fabric swatch, woven zari border strip, and dominant blouse color.
    """
    cw, ch = cutout.size
    aspect = ch / max(cw, 1)
    cat_l = (garment_category or item.get("category") or "Saree").lower()
    is_saree = "saree" in cat_l

    # Draped mannequin/model saree shots are tall silhouettes (aspect >= 1.35) with narrow waist/shoulders
    is_draped = aspect >= 1.32
    if HAS_CV2:
        arr = np.array(cutout)
        alpha = arr[:, :, 3] > 60
        top_fill = float(np.mean(alpha[: max(1, ch // 5), :]))
        mid_fill = float(np.mean(alpha[ch // 3 : 2 * ch // 3, :]))
        # Flat folded rectangular sarees fill >75% of the top corners too
        if top_fill > 0.72 and mid_fill > 0.75 and aspect < 1.55:
            is_draped = False

        # Extract fabric swatch from rich central interior (avoiding transparent bg)
        cy1, cy2 = int(ch * 0.35), int(ch * 0.70)
        cx1, cx2 = int(cw * 0.28), int(cw * 0.72)
        patch = arr[cy1:cy2, cx1:cx2]
        valid = patch[patch[:, :, 3] > 160][:, :3]
        if len(valid) > 40:
            body_rgb = tuple(int(v) for v in np.median(valid, axis=0))
        else:
            body_rgb = _hex_to_rgb(item.get("primary_hex"), (155, 27, 48))

        # Extract ornate bottom border strip (last 10% of garment)
        by1, by2 = max(0, int(ch * 0.87)), ch
        border_crop = cutout.crop((int(cw * 0.15), by1, int(cw * 0.85), by2))
    else:
        body_rgb = _hex_to_rgb(item.get("primary_hex"), (155, 27, 48))
        border_crop = cutout.crop((0, int(ch * 0.85), cw, ch))

    accent_rgb = _hex_to_rgb(item.get("accent_hex"), (212, 175, 55))
    return {
        "is_saree": is_saree,
        "is_draped": is_draped,
        "body_rgb": body_rgb,
        "accent_rgb": accent_rgb,
        "border_strip": border_crop,
    }


# ==================== PIECEWISE MESH WARPING & SAREE DRAPING ====================

def _piecewise_affine_warp(src_rgba: np.ndarray, src_pts: np.ndarray, dst_pts: np.ndarray, out_w: int, out_h: int) -> np.ndarray:
    """
    Deform a garment image along a structured grid using piecewise-triangle affine warping
    (cv2.getAffineTransform + cv2.warpAffine per triangle) for smooth, distortion-free fitting.
    """
    out = np.zeros((out_h, out_w, 4), dtype=np.uint8)
    rect = (0, 0, out_w, out_h)
    subdiv = cv2.Subdiv2D(rect)

    clamped_dst = dst_pts.copy().astype(np.float32)
    clamped_dst[:, 0] = np.clip(clamped_dst[:, 0], 0, out_w - 1)
    clamped_dst[:, 1] = np.clip(clamped_dst[:, 1], 0, out_h - 1)

    pts_list = [(float(p[0]), float(p[1])) for p in clamped_dst]
    for p in pts_list:
        try:
            subdiv.insert(p)
        except Exception:
            pass

    triangles = subdiv.getTriangleList()

    def _find_idx(x, y):
        dists = np.hypot(clamped_dst[:, 0] - x, clamped_dst[:, 1] - y)
        idx = int(np.argmin(dists))
        return idx if dists[idx] < 2.5 else -1

    for t in triangles:
        i0 = _find_idx(t[0], t[1])
        i1 = _find_idx(t[2], t[3])
        i2 = _find_idx(t[4], t[5])
        if i0 < 0 or i1 < 0 or i2 < 0 or len({i0, i1, i2}) < 3:
            continue

        tri_src = np.float32([src_pts[i0], src_pts[i1], src_pts[i2]])
        tri_dst = np.float32([clamped_dst[i0], clamped_dst[i1], clamped_dst[i2]])

        r_src = cv2.boundingRect(tri_src)
        r_dst = cv2.boundingRect(tri_dst)
        if r_src[2] <= 1 or r_src[3] <= 1 or r_dst[2] <= 1 or r_dst[3] <= 1:
            continue

        sx, sy, sw, sh = r_src
        dx, dy, dw, dh = r_dst
        if sx < 0 or sy < 0 or sx + sw > src_rgba.shape[1] or sy + sh > src_rgba.shape[0]:
            continue
        if dx < 0 or dy < 0 or dx + dw > out_w or dy + dh > out_h:
            continue

        src_crop = src_rgba[sy : sy + sh, sx : sx + sw]
        tri_src_local = tri_src - np.float32([sx, sy])
        tri_dst_local = tri_dst - np.float32([dx, dy])

        mat = cv2.getAffineTransform(tri_src_local, tri_dst_local)
        warped_patch = cv2.warpAffine(
            src_crop,
            mat,
            (dw, dh),
            flags=cv2.INTER_LINEAR,
            borderMode=cv2.BORDER_CONSTANT,
            borderValue=(0, 0, 0, 0),
        )

        tri_mask = np.zeros((dh, dw), dtype=np.uint8)
        cv2.fillConvexPoly(tri_mask, np.int32(np.round(tri_dst_local)), 255)
        roi = out[dy : dy + dh, dx : dx + dw]
        mask_bool = (tri_mask > 0) & (warped_patch[:, :, 3] > roi[:, :, 3])
        roi[mask_bool] = warped_patch[mask_bool]

    return out


def _estimate_garment_grid(cutout_rgba: np.ndarray) -> np.ndarray:
    """
    Build a 5-row x 3-col (15-point) anatomical grid over the segmented garment cutout.
    Rows: top shoulder (0.01), upper torso/bust (0.20), waist (0.42), hip (0.66), hem (0.98).
    """
    gh, gw = cutout_rgba.shape[:2]
    alpha = cutout_rgba[:, :, 3] > 40
    row_fractions = [0.01, 0.20, 0.42, 0.66, 0.98]
    pts = []
    # Include outer left/right margin of cutout consistently so hanging sleeves & pallu edges aren't clipped
    for idx, rf in enumerate(row_fractions):
        ry = int(np.clip(rf * (gh - 1), 0, gh - 1))
        if idx == 0:
            # Top shoulder span
            band = alpha[0 : max(6, int(gh * 0.14)), :]
        else:
            band = alpha[max(0, ry - 8) : min(gh, ry + 9), :]
        xs = np.where(np.any(band, axis=0))[0]
        if len(xs) >= 4:
            lx, rx = float(xs[0]), float(xs[-1])
        else:
            lx, rx = 0.05 * gw, 0.95 * gw
        # At shoulder/bust rows, ensure grid spans full shoulder width cleanly without pinching
        if idx == 1:
            lx = min(lx, 0.02 * gw)
            rx = max(rx, 0.98 * gw)
        cx = (lx + rx) * 0.5
        pts.extend([(lx, float(ry)), (cx, float(ry)), (rx, float(ry))])
    return np.array(pts, dtype=np.float32)


def _build_body_target_grid(geom: dict, w: int, h: int, is_saree: bool = True) -> np.ndarray:
    """Build matching 5x3 (15-point) customer body target grid using anatomical virtual_hem_y."""
    lx, rx = float(geom["left_x"]), float(geom["right_x"])
    cx = float(geom["center_x"])
    lsy = float(geom.get("left_sy", geom["shoulder_y"]))
    rsy = float(geom.get("right_sy", geom["shoulder_y"]))
    sy = 0.5 * (lsy + rsy)
    wy = float(geom["waist_y"])
    full_hem_y = float(geom.get("virtual_hem_y", geom["hem_y"]))
    if is_saree:
        hem_y = full_hem_y
        hy = wy + 0.36 * (hem_y - wy)
    else:
        # Upper garments / jackets / kurtas end around mid-thigh / hip rather than ankle
        torso_h = max(45.0, wy - sy)
        hem_y = wy + 0.62 * torso_h
        hy = wy + 0.32 * torso_h

    shoulder_w = max(60.0, rx - lx)
    pad = shoulder_w * (0.24 if is_saree else 0.14)
    s_lx, s_rx = max(2.0, lx - pad), min(w - 2.0, rx + pad)
    bust_y = sy + 0.42 * (wy - sy)
    b_lx, b_rx = max(2.0, lx - pad * 0.92), min(w - 2.0, rx + pad * 0.92)

    w_half = shoulder_w * (0.58 if is_saree else 0.54)
    w_lx, w_rx = max(2.0, cx - w_half), min(w - 2.0, cx + w_half)

    if is_saree:
        hip_lx = max(2.0, min(float(geom["hip_lx"]) - shoulder_w * 0.16, w_lx))
        hip_rx = min(w - 2.0, max(float(geom["hip_rx"]) + shoulder_w * 0.16, w_rx))
        hem_half = max(w_half * 1.24, (hip_rx - hip_lx) * 0.58)
    else:
        hip_lx = max(2.0, cx - w_half * 1.04)
        hip_rx = min(w - 2.0, cx + w_half * 1.04)
        hem_half = w_half * 1.08
    hem_lx, hem_rx = max(2.0, cx - hem_half), min(w - 2.0, cx + hem_half)

    pts = [
        (s_lx, lsy - 6), (cx, sy - 6), (s_rx, rsy - 6),
        (b_lx, bust_y), (cx, bust_y), (b_rx, bust_y),
        (w_lx, wy), (cx, wy), (w_rx, wy),
        (hip_lx, hy), (cx, hy), (hip_rx, hy),
        (hem_lx, hem_y), (cx, hem_y), (hem_rx, hem_y),
    ]
    return np.array(pts, dtype=np.float32)


def _draw_matching_blouse_layer(w: int, h: int, geom: dict, blouse_rgb: tuple[int, int, int], accent_rgb: tuple[int, int, int]) -> np.ndarray:
    """Create fitted blouse base under saree pallu with natural curved U-neckline below throat."""
    layer = np.zeros((h, w, 4), dtype=np.uint8)
    lx, rx = geom["left_x"], geom["right_x"]
    sy = geom["shoulder_y"]
    wy = geom["waist_y"]
    cx = geom["center_x"]
    sw = max(60, rx - lx)
    neck_y = geom["neck_y"]

    # Fitted blouse silhouette (shoulders + cap sleeves -> tapered waist) with clean U-neck
    blouse_poly = np.array(
        [
            [max(0, lx - int(sw * 0.14)), sy + int(sw * 0.04)],
            [lx + int(sw * 0.14), max(neck_y + 2, sy - int(sw * 0.04))],
            [cx, sy + int(sw * 0.26)],
            [rx - int(sw * 0.14), max(neck_y + 2, sy - int(sw * 0.04))],
            [min(w - 1, rx + int(sw * 0.14)), sy + int(sw * 0.04)],
            [min(w - 1, rx + int(sw * 0.16)), sy + int(sw * 0.28)],
            [rx - int(sw * 0.04), sy + int(sw * 0.28)],
            [cx + int(sw * 0.42), min(wy, sy + int((wy - sy) * 0.88))],
            [cx - int(sw * 0.42), min(wy, sy + int((wy - sy) * 0.88))],
            [lx + int(sw * 0.04), sy + int(sw * 0.28)],
            [max(0, lx - int(sw * 0.16)), sy + int(sw * 0.28)],
        ],
        dtype=np.int32,
    )
    b_col = tuple(max(18, int(c * 0.84)) for c in blouse_rgb)
    cv2.fillPoly(layer, [blouse_poly], (*b_col, 238))

    # Subtle sleeve border trim
    cv2.line(
        layer,
        (max(0, lx - int(sw * 0.19)), sy + int(sw * 0.32)),
        (lx + int(sw * 0.06), sy + int(sw * 0.30)),
        (*accent_rgb, 240),
        max(3, int(sw * 0.035)),
    )
    cv2.line(
        layer,
        (min(w - 1, rx + int(sw * 0.19)), sy + int(sw * 0.32)),
        (rx - int(sw * 0.06), sy + int(sw * 0.30)),
        (*accent_rgb, 240),
        max(3, int(sw * 0.035)),
    )
    layer[:, :, 3] = cv2.GaussianBlur(layer[:, :, 3], (5, 5), 0)
    return layer


def _synthesize_flat_saree_drape(
    w: int,
    h: int,
    geom: dict,
    cutout: Image.Image,
    analysis: dict,
) -> np.ndarray:
    """
    Construct a 3-zone Nivi saree drape (blouse + pleated lower skirt with bottom border +
    diagonal curved pallu across left shoulder with dual borders) from a flat/folded saree image.
    """
    swatch = cutout.crop((int(cutout.width * 0.15), int(cutout.height * 0.15), int(cutout.width * 0.85), int(cutout.height * 0.85)))
    if swatch.width < 16 or swatch.height < 16:
        swatch = cutout
    sw_rgb = np.array(swatch.convert("RGB"))
    sh_s, sw_s = sw_rgb.shape[:2]

    border_img = analysis["border_strip"].convert("RGB")
    border_np = np.array(border_img)

    lx, rx = geom["left_x"], geom["right_x"]
    cx = geom["center_x"]
    sy = geom["shoulder_y"]
    wy = geom["waist_y"]
    hem_y = geom.get("virtual_hem_y", geom["hem_y"])
    sw = max(70, rx - lx)

    # 1. Blouse Layer
    canvas = _draw_matching_blouse_layer(w, h, geom, analysis["body_rgb"], analysis["accent_rgb"])

    # 2. Lower Skirt & Nivi Front Pleats (tiled fabric warped to waist -> flared hem)
    skirt_h = max(60, hem_y - wy + 12)
    skirt_w = max(80, int(sw * 1.45))
    tiled_skirt = cv2.resize(sw_rgb, (skirt_w, skirt_h), interpolation=cv2.INTER_CUBIC)

    # Apply sinusoidal vertical Nivi pleat shading + perspective fold gathering in center
    xs = np.linspace(-1.0, 1.0, skirt_w)[None, :]
    ys = np.linspace(0.0, 1.0, skirt_h)[:, None]
    center_mask = np.exp(-((xs / 0.36) ** 2))
    pleat_wave = np.cos(xs * 26.0 - ys * 1.2)
    shade = 1.0 + center_mask * (0.14 * pleat_wave - 0.06)
    # Natural depth darkening near side edges
    side_shade = 1.0 - 0.22 * (xs ** 2)
    skirt_shaded = np.clip(tiled_skirt.astype(np.float32) * (shade * side_shade)[:, :, None], 0, 255).astype(np.uint8)

    # Map bottom zari border strip onto lower hem of skirt
    b_h = max(14, int(skirt_h * 0.11))
    b_resized = cv2.resize(border_np, (skirt_w, b_h), interpolation=cv2.INTER_CUBIC)
    skirt_shaded[-b_h:, :, :] = cv2.addWeighted(skirt_shaded[-b_h:, :, :], 0.20, b_resized, 0.80, 0)

    skirt_rgba = np.dstack([skirt_shaded, np.full((skirt_h, skirt_w), 248, dtype=np.uint8)])
    # Warp rectangle to tapered waist -> flared ankle trapezoid
    src_quad = np.float32([[0, 0], [skirt_w - 1, 0], [skirt_w - 1, skirt_h - 1], [0, skirt_h - 1]])
    w_lx, w_rx = max(4, cx - int(sw * 0.56)), min(w - 4, cx + int(sw * 0.56))
    h_lx, h_rx = max(4, cx - int(sw * 0.72)), min(w - 4, cx + int(sw * 0.72))
    dst_quad = np.float32([[w_lx, wy - 8], [w_rx, wy - 8], [h_rx, hem_y], [h_lx, hem_y]])
    mat = cv2.getPerspectiveTransform(src_quad, dst_quad)
    warped_skirt = cv2.warpPerspective(skirt_rgba, mat, (w, h), flags=cv2.INTER_LINEAR)

    # Composite skirt onto canvas
    s_alpha = warped_skirt[:, :, 3:4].astype(np.float32) / 255.0
    canvas[:, :, :3] = (warped_skirt[:, :, :3] * s_alpha + canvas[:, :, :3] * (1.0 - s_alpha)).astype(np.uint8)
    canvas[:, :, 3] = np.maximum(canvas[:, :, 3], warped_skirt[:, :, 3])

    # 3. Diagonal Draped Pallu (right hip -> torso -> over left shoulder)
    pallu_len = int(math.hypot(sw * 1.1, (wy - sy) * 1.25)) + 60
    pallu_thick = max(48, int(sw * 0.42))
    pallu_tex = cv2.resize(sw_rgb, (pallu_thick, pallu_len), interpolation=cv2.INTER_CUBIC)
    # Add diagonal pleat folds + dual zari border edges along pallu length
    p_xs = np.linspace(-1.0, 1.0, pallu_thick)[None, :]
    p_shade = 1.0 + 0.12 * np.cos(p_xs * 14.0)
    pallu_tex = np.clip(pallu_tex.astype(np.float32) * p_shade[:, :, None], 0, 255).astype(np.uint8)
    bw = max(6, int(pallu_thick * 0.15))
    edge_strip = cv2.resize(border_np, (bw, pallu_len), interpolation=cv2.INTER_CUBIC)
    pallu_tex[:, :bw, :] = cv2.addWeighted(pallu_tex[:, :bw, :], 0.25, edge_strip, 0.75, 0)
    pallu_tex[:, -bw:, :] = cv2.addWeighted(pallu_tex[:, -bw:, :], 0.25, edge_strip, 0.75, 0)

    pallu_rgba = np.dstack([pallu_tex, np.full((pallu_len, pallu_thick), 250, dtype=np.uint8)])
    # Map pallu across torso from customer's right shoulder/pallu shoulder to opposite hip
    src_p = np.float32([[0, 0], [pallu_thick - 1, 0], [pallu_thick - 1, pallu_len - 1], [0, pallu_len - 1]])
    # Note: in mirrored mirror view, wearer's left shoulder is typically on right side of image (rx)
    sh_in = max(0, rx - int(sw * 0.28))
    sh_out = min(w - 1, rx + int(sw * 0.12))
    hip_in = max(0, cx - int(sw * 0.56))
    hip_out = max(0, cx - int(sw * 0.08))
    dst_p = np.float32(
        [
            [sh_in, max(0, sy - int(sw * 0.05))],
            [sh_out, max(0, sy + int(sw * 0.04))],
            [hip_out, min(h - 1, wy + int(sw * 0.28))],
            [hip_in, min(h - 1, wy + int(sw * 0.10))],
        ]
    )
    p_mat = cv2.getPerspectiveTransform(src_p, dst_p)
    warped_pallu = cv2.warpPerspective(pallu_rgba, p_mat, (w, h), flags=cv2.INTER_LINEAR)

    # Soft drop shadow under pallu edge
    shadow_mask = cv2.GaussianBlur(warped_pallu[:, :, 3], (19, 19), 0)
    shadow_shifted = np.roll(shadow_mask, shift=6, axis=0)
    shadow_alpha = (shadow_shifted.astype(np.float32) / 255.0) * 0.30 * (canvas[:, :, 3] > 20)
    canvas[:, :, :3] = (canvas[:, :, :3].astype(np.float32) * (1.0 - shadow_alpha[:, :, None])).astype(np.uint8)

    p_alpha = warped_pallu[:, :, 3:4].astype(np.float32) / 255.0
    canvas[:, :, :3] = (warped_pallu[:, :, :3] * p_alpha + canvas[:, :, :3] * (1.0 - p_alpha)).astype(np.uint8)
    canvas[:, :, 3] = np.maximum(canvas[:, :, 3], warped_pallu[:, :, 3])
    canvas[:, :, 3] = cv2.GaussianBlur(canvas[:, :, 3], (5, 5), 0)
    return canvas


def _composite_with_lighting_and_protection(
    person_img: Image.Image,
    garment_layer_rgba: np.ndarray,
    geom: dict,
    clothes_mask_img: Image.Image | None = None,
    arm_mask_img: Image.Image | None = None,
    seg_mask_img: Image.Image | None = None,
) -> Image.Image:
    """
    Blend deformed saree onto customer with:
      1. Low-frequency Lab lighting modulation matching the customer's room light
      2. Body silhouette boundary gating (so garment never spills onto background wall)
      3. Neckline, hair, glasses & head restoration
      4. Natural forearm/hand occlusion on top of fabric
    """
    w, h = person_img.size
    person_rgb = np.array(person_img.convert("RGB"))
    g_rgb = garment_layer_rgba[:h, :w, :3].copy()
    g_alpha = garment_layer_rgba[:h, :w, 3].copy()

    # 1. Subtle Lab illumination transfer from customer torso onto draped garment
    person_lab = cv2.cvtColor(person_rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
    p_lum = cv2.GaussianBlur(person_lab[:, :, 0], (41, 41), 0)
    sy, hem_y = geom["shoulder_y"], min(h, geom["hem_y"])
    torso_lum = p_lum[max(0, sy) : max(sy + 1, hem_y), max(0, geom["left_x"]) : min(w, geom["right_x"])]
    mean_lum = float(np.mean(torso_lum)) if torso_lum.size > 0 else 128.0
    mean_lum = max(55.0, min(200.0, mean_lum))

    garment_lab = cv2.cvtColor(g_rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
    lum_ratio = np.clip(p_lum / mean_lum, 0.72, 1.25)
    garment_lab[:, :, 0] = np.clip(garment_lab[:, :, 0] * (0.65 + 0.35 * lum_ratio), 0, 255)
    lit_garment_rgb = cv2.cvtColor(garment_lab.astype(np.uint8), cv2.COLOR_LAB2RGB)

    # 2. If MediaPipe multi-class segmentation mask (0=bg, 1=hair, 2=body-skin, 3=face, 4=clothes, 5=acc) is provided:
    protect_top_mask = None
    if seg_mask_img is not None:
        seg_arr = np.array(seg_mask_img.convert("L").resize((w, h), Image.Resampling.NEAREST))
        # Person foreground dilated slightly so saree silhouette can drape smoothly without leaking far onto wall
        person_fg = ((seg_arr > 0) & (seg_arr <= 5)).astype(np.uint8) * 255
        dil_k = max(9, int((geom["right_x"] - geom["left_x"]) * 0.16))
        if dil_k % 2 == 0:
            dil_k += 1
        body_envelope = cv2.dilate(person_fg, np.ones((dil_k, dil_k), np.uint8))
        body_envelope = cv2.GaussianBlur(body_envelope, (11, 11), 0)
        g_alpha = (g_alpha.astype(np.float32) * (body_envelope.astype(np.float32) / 255.0)).astype(np.uint8)

        # Preserve hair, face, accessories strictly
        protect_top_mask = np.where((seg_arr == 1) | (seg_arr == 3) | (seg_arr == 5), 255, 0).astype(np.uint8)
        # Preserve lower arms / hands (class 2 below shoulders + around wrists)
        skin_mask = np.where(seg_arr == 2, 255, 0).astype(np.uint8)
        skin_mask[: max(0, geom["shoulder_y"] + int(geom["face_box"][3] * 0.35)), :] = 0
        if geom.get("arm_points"):
            arm_roi = np.zeros((h, w), dtype=np.uint8)
            radius = max(36, int((geom["right_x"] - geom["left_x"]) * 0.28))
            for ax, ay in geom["arm_points"]:
                if ay > geom["shoulder_y"] + 15:
                    cv2.circle(arm_roi, (ax, ay), radius, 255, -1)
            skin_mask = cv2.bitwise_and(skin_mask, arm_roi)
        skin_mask = cv2.GaussianBlur(skin_mask, (9, 9), 0)
        g_alpha = (g_alpha.astype(np.float32) * (1.0 - 0.90 * skin_mask.astype(np.float32) / 255.0)).astype(np.uint8)

    # 3. Carve out smooth natural U-shaped neck/collarbone opening (never a flat horizontal chop)
    fx, fy, fw, fh = geom["face_box"]
    neck_cut = np.zeros((h, w), dtype=np.uint8)
    cx = geom["center_x"]
    neck_w = max(20, int(fw * 0.42))
    neck_y = geom["neck_y"]
    cv2.ellipse(neck_cut, (cx, neck_y), (neck_w, max(16, int(fh * 0.30))), 0, 0, 360, 255, -1)
    # Keep anything strictly above top shoulder line clear of face/chin
    top_clear = max(0, min(geom["shoulder_y"] - 14, fy + fh))
    if top_clear > 0:
        neck_cut[:top_clear, :] = 255
    neck_cut = cv2.GaussianBlur(neck_cut, (13, 13), 0)
    g_alpha = (g_alpha.astype(np.float32) * (1.0 - neck_cut.astype(np.float32) / 255.0)).astype(np.uint8)

    # 4. Backward-compatible forearm mask fallback if seg_mask_img wasn't passed
    if seg_mask_img is None and arm_mask_img is not None:
        a_arr = np.array(arm_mask_img.convert("L").resize((w, h), Image.Resampling.BILINEAR))
        a_arr[: max(0, geom["shoulder_y"] + int(fh * 0.45)), :] = 0
        if geom.get("arm_points"):
            arm_roi = np.zeros((h, w), dtype=np.uint8)
            radius = max(36, int((geom["right_x"] - geom["left_x"]) * 0.28))
            for ax, ay in geom["arm_points"]:
                if ay > geom["shoulder_y"] + 15:
                    cv2.circle(arm_roi, (ax, ay), radius, 255, -1)
            a_arr = cv2.bitwise_and(a_arr, arm_roi)
        a_arr = cv2.GaussianBlur(a_arr, (9, 9), 0)
        g_alpha = (g_alpha.astype(np.float32) * (1.0 - 0.90 * a_arr.astype(np.float32) / 255.0)).astype(np.uint8)

    # 5. Feathered alpha composite onto original customer photo
    alpha_f = cv2.GaussianBlur(g_alpha, (5, 5), 0).astype(np.float32)[:, :, None] / 255.0
    blended = (lit_garment_rgb.astype(np.float32) * alpha_f + person_rgb.astype(np.float32) * (1.0 - alpha_f)).astype(np.uint8)

    if protect_top_mask is not None:
        pt_f = cv2.GaussianBlur(protect_top_mask, (5, 5), 0).astype(np.float32)[:, :, None] / 255.0
        blended = (person_rgb.astype(np.float32) * pt_f + blended.astype(np.float32) * (1.0 - pt_f)).astype(np.uint8)

    result = Image.fromarray(blended, mode="RGB").convert("RGBA")

    # 6. Strict Face & Head Pixel Restoration on top
    pad_x = int(fw * 0.48)
    pad_top = int(fh * 0.60)
    pad_bot = int(fh * 0.14)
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


def _pil_extract_layout_and_warp(
    person_img: Image.Image,
    item: dict,
    garment_img: Image.Image | None,
    garment_category: str,
    geom: dict,
    seg_mask_img: Image.Image | None = None,
) -> tuple[Image.Image, str]:
    """
    Pure-Pillow native C mesh-warping & 3-zone Nivi saree draping for serverless hosts
    where OpenCV is absent (e.g. Vercel 250MB Python runtime).
    """
    w, h = person_img.size
    canvas_h = max(h, int(geom.get("virtual_hem_y", h)) + 16)
    cat_l = (garment_category or item.get("category") or "Saree").lower()
    is_saree = "saree" in cat_l

    if garment_img is None:
        p_rgb = _hex_to_rgb(item.get("primary_hex"), (155, 27, 48))
        a_rgb = _hex_to_rgb(item.get("accent_hex"), (212, 175, 55))
        garment_img = Image.new("RGBA", (220, 260), (*p_rgb, 255))
        ImageDraw.Draw(garment_img).rectangle([0, 224, 220, 260], fill=(*a_rgb, 255))

    cutout = _extract_clean_garment_cutout(garment_img)
    cw, ch = cutout.size
    is_draped = (ch / max(cw, 1)) >= 1.32

    lx, rx = geom["left_x"], geom["right_x"]
    cx = geom["center_x"]
    sy = geom["shoulder_y"]
    wy = geom["waist_y"]
    hem_y = int(geom.get("virtual_hem_y", geom["hem_y"])) if is_saree else int(wy + 0.62 * max(45, wy - sy))
    sw = max(60, rx - lx)

    garment_layer = Image.new("RGBA", (w, canvas_h), (0, 0, 0, 0))

    # Pad cutout with 2px transparent border so out-of-quad sampling renders clean transparency
    padded = Image.new("RGBA", (cw + 4, ch + 4), (0, 0, 0, 0))
    padded.paste(cutout, (2, 2))
    pw, ph = padded.size

    if is_draped:
        # 4-band multi-quad anatomical taper warp using Pillow's native C Image.Transform.MESH
        pad = int(sw * (0.22 if is_saree else 0.16))
        s_lx, s_rx = max(2, lx - pad), min(w - 2, rx + pad)
        w_half = int(sw * 0.56)
        w_lx, w_rx = max(2, cx - w_half), min(w - 2, cx + w_half)
        hip_y = wy + int(0.36 * (hem_y - wy))
        h_half = int(sw * (0.64 if is_saree else 0.58))
        h_lx, h_rx = max(2, cx - h_half), min(w - 2, cx + h_half)
        hem_half = int(sw * (0.72 if is_saree else 0.60))
        hem_lx, hem_rx = max(2, cx - hem_half), min(w - 2, cx + hem_half)

        y0, y1, y2, y3 = max(0, sy - 6), wy, hip_y, hem_y
        sy0, sy1, sy2, sy3 = 2, 2 + int(ch * 0.42), 2 + int(ch * 0.68), 2 + ch
        quad_rows = [
            (sy0, sy1, s_lx, s_rx, y0, w_lx, w_rx, y1),
            (sy1, sy2, w_lx, w_rx, y1, h_lx, h_rx, y2),
            (sy2, sy3, h_lx, h_rx, y2, hem_lx, hem_rx, y3),
        ]
        mesh_pairs = []
        for s_top, s_bot, tx1, tx2, ty_top, bx1, bx2, ty_bot in quad_rows:
            if ty_bot <= ty_top or s_bot <= s_top:
                continue
            bx_min = max(0, min(tx1, bx1))
            bx_max = min(w, max(tx2, bx2))
            if bx_max <= bx_min:
                continue
            tw_r = max(1, tx2 - tx1)
            bw_r = max(1, bx2 - bx1)
            ulx = 2 + (bx_min - tx1) / tw_r * cw
            urx = 2 + (bx_max - tx1) / tw_r * cw
            llx = 2 + (bx_min - bx1) / bw_r * cw
            lrx = 2 + (bx_max - bx1) / bw_r * cw
            mesh_pairs.append(((bx_min, ty_top, bx_max, ty_bot), (ulx, s_top, llx, s_bot, lrx, s_bot, urx, s_top)))
        if mesh_pairs:
            garment_layer = padded.transform(
                (w, canvas_h), Image.Transform.MESH, mesh_pairs, resample=Image.Resampling.BILINEAR
            )
        mode_tag = "pil_saree_mesh_warp"
    else:
        # 3-zone Nivi Saree Drape (blouse + pleated lower skirt + diagonal pallu) in pure Pillow
        p_rgb = _hex_to_rgb(item.get("primary_hex"), (155, 27, 48))
        a_rgb = _hex_to_rgb(item.get("accent_hex"), (212, 175, 55))
        draw = ImageDraw.Draw(garment_layer)

        # Fitted blouse
        b_col = tuple(max(18, int(c * 0.84)) for c in p_rgb)
        draw.polygon(
            [
                (max(0, lx - int(sw * 0.14)), sy + 4),
                (lx + int(sw * 0.16), max(geom["neck_y"], sy - 6)),
                (cx, sy + int(sw * 0.24)),
                (rx - int(sw * 0.16), max(geom["neck_y"], sy - 6)),
                (min(w - 1, rx + int(sw * 0.14)), sy + 4),
                (cx + int(sw * 0.42), wy),
                (cx - int(sw * 0.42), wy),
            ],
            fill=(*b_col, 235),
        )
        # Pleated lower skirt from fabric swatch
        skirt_w = max(70, int(sw * 1.40))
        skirt_h = max(60, hem_y - wy + 10)
        swatch = cutout.resize((skirt_w, skirt_h), Image.Resampling.LANCZOS)
        garment_layer.alpha_composite(swatch, dest=(max(0, cx - skirt_w // 2), max(0, wy - 6)))
        # Diagonal pallu across torso
        draw.polygon(
            [
                (max(0, rx - int(sw * 0.26)), max(0, sy - 6)),
                (min(w - 1, rx + int(sw * 0.14)), sy + 6),
                (max(0, cx - int(sw * 0.08)), min(canvas_h - 1, wy + int(sw * 0.30))),
                (max(0, cx - int(sw * 0.56)), min(canvas_h - 1, wy + int(sw * 0.10))),
            ],
            fill=(*p_rgb, 235),
        )
        draw.line(
            [(max(0, rx - int(sw * 0.24)), sy), (max(0, cx - int(sw * 0.54)), wy + int(sw * 0.10))],
            fill=(*a_rgb, 245),
            width=max(4, int(sw * 0.05)),
        )
        mode_tag = "pil_nivi_saree_drape"

    # Crop garment_layer to camera frame height (w, h)
    garment_cropped = garment_layer.crop((0, 0, w, h))

    # Carve curved neck opening & restore strict face/head/hair pixels
    fx, fy, fw, fh = geom["face_box"]
    g_r, g_g, g_b, g_a = garment_cropped.split()
    a_draw = ImageDraw.Draw(g_a)
    neck_y = geom["neck_y"]
    a_draw.ellipse(
        [cx - max(20, int(fw * 0.42)), neck_y - int(fh * 0.30), cx + max(20, int(fw * 0.42)), neck_y + int(fh * 0.30)],
        fill=0,
    )
    top_clear = max(0, min(sy - 12, fy + fh))
    if top_clear > 0:
        a_draw.rectangle([0, 0, w, top_clear], fill=0)
    g_a = g_a.filter(ImageFilter.GaussianBlur(radius=3))
    garment_cropped.putalpha(g_a)

    result = Image.alpha_composite(person_img.convert("RGBA"), garment_cropped)

    # Restore MediaPipe hair/face/accessory mask if provided
    if seg_mask_img is not None:
        s_arr = seg_mask_img.convert("L").resize((w, h), Image.Resampling.NEAREST)
        # Pixel values 1, 3, 5 correspond to hair, face, accessories
        hf_mask = s_arr.point(lambda p: 255 if p in (1, 3, 5) else 0).filter(ImageFilter.GaussianBlur(radius=2))
        result.paste(person_img.convert("RGBA"), (0, 0), hf_mask)

    # Strict oval head/face pixel protection
    pad_x = int(fw * 0.48)
    pad_top = int(fh * 0.60)
    pad_bot = int(fh * 0.14)
    hx1, hy1 = max(0, fx - pad_x), max(0, fy - pad_top)
    hx2, hy2 = min(w, fx + fw + pad_x), min(h, fy + fh + pad_bot)
    if hx2 > hx1 and hy2 > hy1:
        head_crop = person_img.crop((hx1, hy1, hx2, hy2))
        head_mask = Image.new("L", head_crop.size, 0)
        ImageDraw.Draw(head_mask).ellipse([2, 2, head_crop.size[0] - 2, head_crop.size[1] - 2], fill=255)
        head_mask = head_mask.filter(ImageFilter.GaussianBlur(radius=8))
        result.paste(head_crop, (hx1, hy1), head_mask)

    return result, mode_tag


def _local_pose_aligned_tryon(
    person_img: Image.Image,
    item: dict,
    garment_img: Image.Image | None,
    garment_category: str = "Saree",
    body_landmarks: dict | None = None,
    clothes_mask_img: Image.Image | None = None,
    arm_mask_img: Image.Image | None = None,
    seg_mask_img: Image.Image | None = None,
) -> tuple[Image.Image, str]:
    """
    Pose-warped, saree-aware CV virtual try-on:
      - OpenCV primary: GrabCut + 15-point piecewise-triangle warp + Lab lighting + arm occlusion
      - Pillow serverless fallback: native C Image.Transform.MESH + Nivi drape + face/hair lock
    """
    w, h = person_img.size
    geom = _resolve_body_geometry(person_img, body_landmarks)
    canvas_h = max(h, int(geom.get("virtual_hem_y", h)) + 16)

    if not HAS_CV2:
        return _pil_extract_layout_and_warp(
            person_img,
            item,
            garment_img=garment_img,
            garment_category=garment_category,
            geom=geom,
            seg_mask_img=seg_mask_img,
        )

    if garment_img is None:
        p_rgb = _hex_to_rgb(item.get("primary_hex"), (155, 27, 48))
        a_rgb = _hex_to_rgb(item.get("accent_hex"), (212, 175, 55))
        synth = Image.new("RGBA", (220, 260), (*p_rgb, 255))
        draw = ImageDraw.Draw(synth)
        draw.rectangle([0, 224, 220, 260], fill=(*a_rgb, 255))
        garment_img = synth

    cutout = _extract_clean_garment_cutout(garment_img)
    analysis = _analyze_garment_layout(cutout, item, garment_category)

    if analysis["is_draped"]:
        cut_np = np.array(cutout)
        src_pts = _estimate_garment_grid(cut_np)
        dst_pts = _build_body_target_grid(geom, w, canvas_h, is_saree=analysis["is_saree"])
        warped_garment = _piecewise_affine_warp(cut_np, src_pts, dst_pts, w, canvas_h)

        if analysis["is_saree"]:
            # Check if draped saree already has wide blouse sleeves in upper 22%
            top_band = cut_np[: max(8, int(cut_np.shape[0] * 0.22)), :, 3] > 60
            top_xs = np.where(np.any(top_band, axis=0))[0]
            top_span = (int(top_xs[-1] - top_xs[0]) / max(cut_np.shape[1], 1)) if len(top_xs) > 4 else 0.0
            if top_span > 0.78:
                # Saree already includes sleeves — avoid protruding synthetic sleeves underneath
                garment_layer = warped_garment
            else:
                blouse_layer = _draw_matching_blouse_layer(w, canvas_h, geom, analysis["body_rgb"], analysis["accent_rgb"])
                w_alpha = warped_garment[:, :, 3:4].astype(np.float32) / 255.0
                blended_rgb = (warped_garment[:, :, :3] * w_alpha + blouse_layer[:, :, :3] * (1.0 - w_alpha)).astype(np.uint8)
                blended_a = np.maximum(warped_garment[:, :, 3], blouse_layer[:, :, 3])
                garment_layer = np.dstack([blended_rgb, blended_a])
            mode_tag = "cv_saree_mesh_warp"
        else:
            garment_layer = warped_garment
            mode_tag = "cv_garment_mesh_warp"
    else:
        garment_layer = _synthesize_flat_saree_drape(w, canvas_h, geom, cutout, analysis)
        mode_tag = "cv_nivi_saree_drape"

    result = _composite_with_lighting_and_protection(
        person_img,
        garment_layer,
        geom,
        clothes_mask_img=clothes_mask_img,
        arm_mask_img=arm_mask_img,
        seg_mask_img=seg_mask_img,
    )
    return result, mode_tag


# ==================== SAREE-SHAPED INPAINT MASK & DIFFUSION PROVIDERS ====================

def _build_saree_inpaint_mask(person_img: Image.Image, body_landmarks: dict | None) -> Image.Image:
    """Create a white-on-black saree mask covering upper torso, shoulder pallu & skirt while locking face."""
    w, h = person_img.size
    geom = _resolve_body_geometry(person_img, body_landmarks)
    mask = Image.new("L", (w, h), 0)
    draw = ImageDraw.Draw(mask)
    lx, rx = geom["left_x"], geom["right_x"]
    cx = geom["center_x"]
    sw = max(60, rx - lx)
    sy = geom["shoulder_y"]
    hem_y = geom["hem_y"]
    neck_y = geom["neck_y"]

    poly = [
        (max(0, lx - int(sw * 0.25)), sy),
        (cx - int(sw * 0.16), neck_y + 4),
        (cx + int(sw * 0.16), neck_y + 4),
        (min(w - 1, rx + int(sw * 0.25)), sy),
        (min(w - 1, cx + int(sw * 0.78)), hem_y),
        (max(0, cx - int(sw * 0.78)), hem_y),
    ]
    draw.polygon(poly, fill=255)
    # Carve out head/face box strictly
    fx, fy, fw, fh = geom["face_box"]
    draw.ellipse([fx - int(fw * 0.35), fy - int(fh * 0.45), fx + int(fw * 1.35), fy + int(fh * 1.05)], fill=0)
    return mask.filter(ImageFilter.GaussianBlur(radius=4))


def _try_hf_idm_vton_space(
    person_bytes: bytes,
    garment_bytes: bytes | None,
    prompt: str,
    hf_token: str = "",
    mask_bytes: bytes | None = None,
) -> str | None:
    """Invoke yisol/IDM-VTON Gradio API over HTTP with saree-aware inpaint mask."""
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

    layers = []
    use_auto_mask = True
    if mask_bytes:
        up3 = requests.post(f"{base}/upload", headers=headers, files={"files": ("mask.png", mask_bytes, "image/png")}, timeout=12)
        if up3.ok:
            p3 = up3.json()[0]
            layers = [{"path": p3}]
            use_auto_mask = False

    call = requests.post(
        f"{base}/call/tryon",
        headers=headers,
        json={
            "data": [
                {"background": {"path": p1}, "layers": layers, "composite": None},
                {"path": p2},
                prompt[:250],
                use_auto_mask,
                False,
                28,
                42,
            ]
        },
        timeout=15,
    )
    if not call.ok:
        return None
    event_id = call.json().get("event_id")
    if not event_id:
        return None

    sse = requests.get(f"{base}/call/tryon/{event_id}", headers=headers, stream=True, timeout=60)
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
                    img_res = requests.get(img_url, headers=headers, timeout=18)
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
    model = os.environ.get("GEMINI_IMAGE_MODEL", "gemini-2.5-flash-image")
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
        timeout=30,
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
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json", "Prefer": "wait=40"},
        json={
            "version": version,
            "input": {
                "human_img": person_b64,
                "garm_img": garment_b64,
                "garment_des": prompt[:300],
                "category": "dresses" if "dress" in category.lower() or "saree" in category.lower() else "upper_body",
            },
        },
        timeout=45,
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


def _try_fal_vton(person_b64: str, garment_b64: str | None, fal_key: str, category: str = "Saree") -> str | None:
    """Invoke fal.ai FASHN virtual try-on endpoint when FAL_KEY is configured."""
    if not garment_b64:
        return None
    if not person_b64.startswith("data:"):
        person_b64 = f"data:image/jpeg;base64,{person_b64}"
    if not garment_b64.startswith("data:"):
        garment_b64 = f"data:image/jpeg;base64,{garment_b64}"

    resp = requests.post(
        "https://fal.run/fal-ai/fashn/tryon/v1.5",
        headers={"Authorization": f"Key {fal_key}", "Content-Type": "application/json"},
        json={
            "model_image": person_b64,
            "garment_image": garment_b64,
            "category": "one-pieces" if "saree" in category.lower() or "dress" in category.lower() else "tops",
            "mode": "balanced",
        },
        timeout=45,
    )
    if not resp.ok:
        return None
    imgs = resp.json().get("images") or []
    if imgs and isinstance(imgs[0], dict) and imgs[0].get("url"):
        img_res = requests.get(imgs[0]["url"], timeout=15)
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
    arm_mask_base64: str | None = None,
    segmentation_mask_base64: str | None = None,
) -> dict:
    """
    Execute face-preserving two-image Virtual Try-On strictly in memory.
    Returns `{ preview_image_base64, prompt_used, provider, mode, warnings, latency_ms }`.
    """
    t0 = time.perf_counter()
    prompt = build_saree_drape_prompt(item, garment_category=garment_category)
    provider_pref = (os.environ.get("VTON_PROVIDER") or "auto").lower().strip()
    warnings: list[str] = []

    person_img = _decode_base64_image(image_base64)
    p_buf = io.BytesIO()
    person_img.convert("RGB").save(p_buf, format="JPEG", quality=92)
    person_bytes = p_buf.getvalue()

    garment_img, garment_bytes = _load_garment_image(garment_image_base64, item)
    effective_garment_b64 = (
        ("data:image/jpeg;base64," + base64.b64encode(garment_bytes).decode("ascii"))
        if garment_bytes
        else None
    )

    preview_b64 = None
    used_provider = "cv_saree_drape"
    mode = "cv_pose_warped_drape"

    replicate_token = os.environ.get("REPLICATE_API_TOKEN", "").strip()
    fal_key = os.environ.get("FAL_KEY", "").strip()
    gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()
    hf_token = os.environ.get("HF_TOKEN", "").strip()

    if provider_pref in ("auto", "replicate") and effective_garment_b64:
        if replicate_token:
            try:
                preview_b64 = _try_replicate_idm_vton(
                    image_base64, effective_garment_b64, prompt, replicate_token, category=garment_category
                )
                if preview_b64:
                    used_provider = "replicate_idm_vton"
                    mode = "diffusion"
            except Exception as exc:
                warnings.append(f"Replicate VTON unavailable: {exc}")
        elif provider_pref == "replicate":
            warnings.append("REPLICATE_API_TOKEN not set; using local pose-warped drape.")

    if not preview_b64 and provider_pref in ("auto", "fal") and effective_garment_b64:
        if fal_key:
            try:
                preview_b64 = _try_fal_vton(image_base64, effective_garment_b64, fal_key, category=garment_category)
                if preview_b64:
                    used_provider = "fal_fashn_tryon"
                    mode = "diffusion"
            except Exception as exc:
                warnings.append(f"Fal VTON unavailable: {exc}")
        elif provider_pref == "fal":
            warnings.append("FAL_KEY not set; using local pose-warped drape.")

    if not preview_b64 and provider_pref in ("auto", "gemini"):
        if gemini_key:
            try:
                preview_b64 = _try_gemini_two_image_vton(person_bytes, garment_bytes, prompt, gemini_key)
                if preview_b64:
                    used_provider = "gemini_two_image_vton"
                    mode = "diffusion"
            except Exception as exc:
                warnings.append(f"Gemini VTON unavailable: {exc}")
        elif provider_pref == "gemini":
            warnings.append("GEMINI_API_KEY not set; using local pose-warped drape.")

    if not preview_b64 and (hf_token or provider_pref in ("hf_space", "hf_idm_vton")) and garment_bytes:
        try:
            mask_img = _build_saree_inpaint_mask(person_img, body_landmarks)
            m_buf = io.BytesIO()
            mask_img.save(m_buf, format="PNG")
            preview_b64 = _try_hf_idm_vton_space(
                person_bytes, garment_bytes, prompt, hf_token=hf_token, mask_bytes=m_buf.getvalue()
            )
            if preview_b64:
                used_provider = "hf_idm_vton"
                mode = "diffusion"
        except Exception as exc:
            warnings.append(f"HF IDM-VTON unavailable: {exc}")

    if not preview_b64:
        clothes_mask_img = None
        arm_mask_img = None
        seg_mask_img = None
        if clothes_mask_base64:
            try:
                clothes_mask_img = _decode_base64_image(clothes_mask_base64)
            except Exception:
                clothes_mask_img = None
        if arm_mask_base64:
            try:
                arm_mask_img = _decode_base64_image(arm_mask_base64)
            except Exception:
                arm_mask_img = None
        if segmentation_mask_base64:
            try:
                seg_mask_img = _decode_base64_image(segmentation_mask_base64)
            except Exception:
                seg_mask_img = None

        composited, used_provider = _local_pose_aligned_tryon(
            person_img,
            item,
            garment_img=garment_img,
            garment_category=garment_category,
            body_landmarks=body_landmarks,
            clothes_mask_img=clothes_mask_img,
            arm_mask_img=arm_mask_img,
            seg_mask_img=seg_mask_img,
        )
        if clothes_mask_img is not None:
            clothes_mask_img.close()
        if arm_mask_img is not None:
            arm_mask_img.close()
        if seg_mask_img is not None:
            seg_mask_img.close()
        preview_b64 = _encode_image_base64(composited, fmt="JPEG")
        mode = "cv_pose_warped_drape"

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
        "mode": mode,
        "warnings": warnings,
        "latency_ms": latency_ms,
    }
