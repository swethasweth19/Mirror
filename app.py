"""
VOX AI — Layer 2 Python Flask Backend & Retailer Portal Server

Implements the three-layer architecture from the KSCST proposal:
  - Serves Layer 1 Smart Mirror Edge UI (`/` -> frontend/index.html)
  - Serves Retailer Web Portal (`/portal` -> frontend/portal.html)
  - Manages SQLite Catalogue DB & strictly anonymous Analytics (`backend/db.py`)
  - Orchestrates Layer 3 n8n AI Pipeline (`/webhook/vox-handloom-agent`) with
    seamless in-process fallback when n8n is offline
  - Enforces privacy-by-design: customer images are processed in RAM only and
    never stored on disk or in analytics.
"""

from __future__ import annotations

import csv
import io
import os
import time
import xml.etree.ElementTree as ET
import requests
from dotenv import load_dotenv
from flask import Flask, Response, jsonify, request, send_from_directory
from flask_cors import CORS

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))

from backend.ai_providers import (
    generate_retail_reply,
    match_scanned_image_to_catalogue,
    transcribe_audio_whisper,
)
from backend.db import (
    delete_catalogue_item,
    get_analytics_summary,
    get_catalogue_item,
    init_db,
    list_catalogue,
    log_anonymous_event,
    search_catalogue,
    upsert_catalogue_item,
)
from backend.languages import (
    SUPPORTED_LANGUAGES,
    classify_intent,
    detect_language,
    parse_language_switch_command,
)
from backend.sentiment import analyze_sentiment
from backend.vton import (
    VTONUnavailableError,
    fetch_hf_result_as_base64,
    get_vton_capabilities,
    run_virtual_tryon,
    start_virtual_tryon_job,
)

FRONTEND_DIR = os.path.join(BASE_DIR, "frontend")

app = Flask(__name__, static_folder=FRONTEND_DIR, static_url_path="")
CORS(app)

# Ensure SQLite tables and seed catalogue exist on boot
init_db()

# Ephemeral session metadata ONLY (no images ever cached long-term)
ACTIVE_SESSIONS: dict[str, dict] = {}


def _resolve_catalogue_item(catalogue_id: str | None, query: str) -> dict | None:
    """Prefer an explicit spoken weave/color match in `query` over a stale UI selection."""
    if query:
        matches = search_catalogue(query)
        if matches:
            return matches[0]
    if catalogue_id:
        item = get_catalogue_item(catalogue_id)
        if item:
            return item
    all_items = list_catalogue(active_only=True)
    return all_items[0] if all_items else None


def _try_n8n_pipeline(payload: dict) -> dict | None:
    """Attempt Layer 3 n8n orchestration on the NEW webhook path `/webhook/vox-handloom-agent`."""
    use_n8n = os.environ.get("USE_N8N_BACKEND", "true").lower() in ("1", "true", "yes")
    n8n_url = os.environ.get("N8N_WEBHOOK_URL", "http://localhost:5678/webhook/vox-handloom-agent").strip()
    if not use_n8n or not n8n_url or os.environ.get("VERCEL"):
        return None
    try:
        resp = requests.post(n8n_url, json=payload, timeout=18)
        if resp.ok:
            data = resp.json()
            if isinstance(data, dict) and data.get("reply"):
                return data
    except Exception:
        return None
    return None


@app.route("/")
def index():
    return send_from_directory(FRONTEND_DIR, "index.html")


@app.route("/portal")
def retailer_portal():
    return send_from_directory(FRONTEND_DIR, "portal.html")


@app.route("/<path:path>")
def static_files(path):
    target = os.path.join(FRONTEND_DIR, path)
    if os.path.isfile(target):
        return send_from_directory(FRONTEND_DIR, path)
    # Return genuine 404 for missing API routes or asset files instead of masking with HTML
    if path.startswith(("api/", "assets/")) or "." in os.path.basename(path):
        return jsonify({"error": "Resource not found"}), 404
    return send_from_directory(FRONTEND_DIR, "index.html")


# ==================== Health, Capabilities & Languages ====================
@app.route("/api/health", methods=["GET"])
def api_health():
    return jsonify(
        {
            "status": "ok",
            "service": "VOX AI - Kannada Handloom Smart Mirror",
            "languages": list(SUPPORTED_LANGUAGES.keys()),
            "vton": get_vton_capabilities(),
            "n8n_webhook": os.environ.get(
                "N8N_WEBHOOK_URL", "http://localhost:5678/webhook/vox-handloom-agent"
            ),
            "privacy_mode": "in_memory_only_zero_image_retention",
        }
    )


@app.route("/api/vton/status", methods=["GET"])
def api_vton_status():
    return jsonify(get_vton_capabilities())


@app.route("/api/languages", methods=["GET"])
def api_languages():
    return jsonify({"default": "kn-IN", "languages": SUPPORTED_LANGUAGES})


# ==================== Catalogue CRUD (SQLite) ====================
@app.route("/api/catalogue", methods=["GET", "POST"])
def api_catalogue():
    if request.method == "GET":
        q = request.args.get("q", "").strip()
        category = request.args.get("category", "").strip()
        occasion = request.args.get("occasion", "").strip()
        in_stock_only = request.args.get("in_stock", "").lower() in ("1", "true", "yes")
        if q or category or occasion or in_stock_only:
            items = search_catalogue(
                q,
                category=category,
                occasion=occasion,
                in_stock_only=in_stock_only,
            )
        else:
            items = list_catalogue(active_only=True)
        return jsonify({"items": items, "count": len(items)})

    body = request.get_json(silent=True) or {}
    try:
        item = upsert_catalogue_item(body)
        return jsonify({"success": True, "item": item}), 201
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400


@app.route("/api/catalogue/<item_id>", methods=["GET", "PUT", "DELETE"])
def api_catalogue_item(item_id):
    if request.method == "GET":
        item = get_catalogue_item(item_id)
        if not item:
            return jsonify({"error": "Catalogue item not found"}), 404
        return jsonify({"item": item})

    if request.method == "PUT":
        body = request.get_json(silent=True) or {}
        body["id"] = item_id
        try:
            item = upsert_catalogue_item(body)
            return jsonify({"success": True, "item": item})
        except ValueError as exc:
            return jsonify({"error": str(exc)}), 400

    deleted = delete_catalogue_item(item_id)
    if not deleted:
        return jsonify({"error": "Catalogue item not found"}), 404
    return jsonify({"success": True, "deleted_id": item_id})


# ==================== Orchestration (Layer 2 <-> Layer 3 n8n) ====================
@app.route("/api/orchestrate", methods=["POST", "OPTIONS"])
def api_orchestrate():
    if request.method == "OPTIONS":
        return "", 200

    t0 = time.perf_counter()
    body = request.get_json(silent=True) or {}
    query = (body.get("query") or "").strip()
    current_lang = body.get("language") or "kn-IN"
    strict_lang = bool(body.get("strict_language", False))
    persona = body.get("persona") or "Jarvis"
    session_id = (body.get("session_id") or "default").strip()
    catalogue_id = body.get("catalogue_id")
    has_consent = bool(body.get("has_consent", False))
    intent_hint = body.get("intent_hint")
    image_base64 = body.get("image_base64")  # Held strictly in RAM for this request only
    garment_image_base64 = body.get("garment_image_base64")
    garment_category = (body.get("garment_category") or "Saree").strip()
    garment_name = (body.get("garment_name") or "").strip()
    body_landmarks = body.get("body_landmarks")
    clothes_mask_base64 = body.get("clothes_mask_base64")
    arm_mask_base64 = body.get("arm_mask_base64")
    segmentation_mask_base64 = body.get("segmentation_mask_base64")

    lang_switch = parse_language_switch_command(query)
    if lang_switch:
        detected_lang = lang_switch
    elif strict_lang and not any("\u0900" <= c <= "\u0D7F" for c in query):
        detected_lang = current_lang
    else:
        detected_lang = detect_language(query, current_lang=current_lang)

    intent_info = classify_intent(query, intent_hint=intent_hint, has_image=bool(image_base64))
    intent = intent_info["intent"]
    sentiment_info = analyze_sentiment(query)

    catalogue = list_catalogue(active_only=True)
    scan_match = None
    if garment_image_base64 and (not catalogue_id or catalogue_id == "CUSTOM-UPLOAD"):
        selected_item = {
            "id": "CUSTOM-UPLOAD",
            "name": garment_name or f"Uploaded {garment_category}",
            "name_kn": garment_name or "ಅಪ್ಲೋಡ್ ಮಾಡಿದ ಉಡುಪು / ಸೀರೆ",
            "category": garment_category,
            "weave_type": f"Uploaded {garment_category}",
            "color": "Custom Upload",
            "price_inr": 0,
            "cluster_origin": "Customer / Store Upload",
            "cluster_story": "Custom garment uploaded directly to VOX AI for virtual try-on.",
            "drape_prompt": "",
        }
    else:
        selected_item = _resolve_catalogue_item(catalogue_id, query)

    # Privacy check: reject camera capture if consent was not confirmed
    if intent in ("VIRTUAL_TRYON", "CATALOGUE_SCAN") and image_base64 and not has_consent:
        lang_cfg = SUPPORTED_LANGUAGES.get(detected_lang, SUPPORTED_LANGUAGES["kn-IN"])
        return jsonify(
            {
                "needs_consent": True,
                "intent": intent,
                "language": detected_lang,
                "reply": lang_cfg["consent_prompt"],
                "tts_lang": lang_cfg["tts"],
            }
        ), 200

    # For Catalogue Scan with a camera image, match against live SQLite inventory
    if intent == "CATALOGUE_SCAN" and image_base64 and has_consent and catalogue:
        scan_match = match_scanned_image_to_catalogue(image_base64, catalogue, query=query)
        if scan_match and scan_match.get("item"):
            selected_item = scan_match["item"]

    ACTIVE_SESSIONS[session_id] = {
        "language": detected_lang,
        "last_intent": intent,
        "last_catalogue_id": selected_item["id"] if selected_item else None,
        "updated_at": time.time(),
    }

    # Try Layer 3 n8n pipeline first
    n8n_payload = {
        "session_id": session_id,
        "query": query,
        "language": detected_lang,
        "persona": persona,
        "intent": intent,
        "intent_confidence": intent_info["confidence"],
        "catalogue_item": selected_item,
        "catalogue_summary": catalogue[:12],
        "has_consent": has_consent,
        "image_base64": image_base64 if has_consent else None,
        "garment_image_base64": garment_image_base64,
        "garment_category": garment_category,
        "garment_name": garment_name,
        "body_landmarks": body_landmarks,
        "clothes_mask_base64": clothes_mask_base64,
        "arm_mask_base64": arm_mask_base64,
        "segmentation_mask_base64": segmentation_mask_base64,
    }
    n8n_result = _try_n8n_pipeline(n8n_payload)

    preview_image_base64 = None
    vton_provider = None
    vton_warnings = []
    vton_error = None

    if n8n_result:
        reply = n8n_result.get("reply", "")
        preview_image_base64 = n8n_result.get("preview_image_base64")
        vton_provider = n8n_result.get("provider")
        pipeline_source = "n8n"
    else:
        pipeline_source = "flask-fallback"
        if intent == "VIRTUAL_TRYON" and image_base64 and has_consent and selected_item:
            try:
                vton_out = run_virtual_tryon(
                    image_base64,
                    selected_item,
                    garment_image_base64=garment_image_base64,
                    garment_category=selected_item.get("category") or garment_category,
                    body_landmarks=body_landmarks,
                    clothes_mask_base64=clothes_mask_base64,
                    arm_mask_base64=arm_mask_base64,
                    segmentation_mask_base64=segmentation_mask_base64,
                )
                preview_image_base64 = vton_out["preview_image_base64"]
                vton_provider = vton_out["provider"]
                vton_warnings = vton_out.get("warnings") or []
            except VTONUnavailableError as exc:
                vton_error = str(exc)
                vton_warnings = exc.warnings
            except Exception as exc:
                vton_error = f"Virtual try-on failed: {exc}"
                vton_warnings.append(vton_error)

        reply = generate_retail_reply(
            query=query,
            intent=intent,
            language=detected_lang,
            catalogue=catalogue,
            selected_item=selected_item,
            image_base64=image_base64 if has_consent else None,
            persona=persona,
            sentiment_info=sentiment_info,
        )

    # Clear customer & uploaded garment buffers immediately after processing
    image_base64 = None
    garment_image_base64 = None
    clothes_mask_base64 = None
    arm_mask_base64 = None
    segmentation_mask_base64 = None
    body.pop("image_base64", None)
    body.pop("garment_image_base64", None)
    body.pop("clothes_mask_base64", None)
    body.pop("arm_mask_base64", None)
    body.pop("segmentation_mask_base64", None)

    latency_ms = int((time.perf_counter() - t0) * 1000)
    log_anonymous_event(
        catalogue_id=selected_item["id"] if selected_item else None,
        intent=intent,
        language=detected_lang,
        latency_ms=latency_ms,
        sentiment=sentiment_info["label"],
    )

    tts_lang = SUPPORTED_LANGUAGES.get(detected_lang, SUPPORTED_LANGUAGES["kn-IN"])["tts"]
    return jsonify(
        {
            "reply": reply,
            "intent": intent,
            "intent_confidence": intent_info["confidence"],
            "intent_source": intent_info["source"],
            "sentiment": sentiment_info,
            "language": detected_lang,
            "switched_language": lang_switch,
            "tts_lang": tts_lang,
            "catalogue_item": selected_item,
            "scan_match": (
                {"confidence": scan_match.get("confidence"), "method": scan_match.get("method")}
                if scan_match
                else None
            ),
            "preview_image_base64": preview_image_base64,
            "vton_provider": vton_provider,
            "vton_warnings": vton_warnings,
            "vton_error": vton_error,
            "pipeline_source": pipeline_source,
            "latency_ms": latency_ms,
            "image_erased": True,
        }
    )


def _resolve_tryon_item(body: dict) -> tuple[dict | None, str | None, str]:
    garment_image_base64 = body.get("garment_image_base64")
    garment_category = (body.get("garment_category") or "Saree").strip()
    garment_name = (body.get("garment_name") or "").strip()
    catalogue_id = body.get("catalogue_id") or (body.get("catalogue_item") or {}).get("id")
    query = body.get("query", "")

    if garment_image_base64 and (not catalogue_id or catalogue_id == "CUSTOM-UPLOAD"):
        item = {
            "id": "CUSTOM-UPLOAD",
            "name": garment_name or f"Uploaded {garment_category}",
            "name_kn": garment_name or "ಅಪ್ಲೋಡ್ ಮಾಡಿದ ಉಡುಪು / ಸೀರೆ",
            "category": garment_category,
            "weave_type": f"Uploaded {garment_category}",
            "price_inr": 0,
            "cluster_origin": "Customer Upload",
        }
    else:
        item = _resolve_catalogue_item(catalogue_id, query)
    return item, garment_image_base64, garment_category


@app.route("/api/tryon/start", methods=["POST", "OPTIONS"])
def api_tryon_start():
    """
    Start diffusion Virtual Saree Try-On without hitting serverless timeouts.
    Applies identical preprocessing & conditioning to both catalogue and uploaded sarees.
    """
    if request.method == "OPTIONS":
        return "", 200

    body = request.get_json(silent=True) or {}
    image_base64 = body.get("image_base64")
    has_consent = bool(body.get("has_consent", False))
    language = body.get("language", "en-IN")

    if not has_consent:
        return jsonify({"error": "Customer consent is required before processing your photo."}), 403
    if not image_base64:
        return jsonify({"error": "Please upload or capture your photo first."}), 400

    item, garment_image_base64, garment_category = _resolve_tryon_item(body)
    if not item:
        return jsonify({"error": "No catalogue saree or uploaded garment provided."}), 404

    body_landmarks = body.get("body_landmarks")
    clothes_mask_base64 = body.get("clothes_mask_base64")
    segmentation_mask_base64 = body.get("segmentation_mask_base64")

    try:
        res = start_virtual_tryon_job(
            image_base64,
            item,
            garment_image_base64=garment_image_base64,
            garment_category=item.get("category") or garment_category,
            body_landmarks=body_landmarks,
            clothes_mask_base64=clothes_mask_base64,
            segmentation_mask_base64=segmentation_mask_base64,
            client_hf_handoff=body.get("client_hf_handoff"),
        )
    except VTONUnavailableError as exc:
        return jsonify({"error": str(exc), "warnings": exc.warnings, "capabilities": exc.capabilities}), 503
    except Exception as exc:
        return jsonify({"error": f"Invalid image or preprocessing failure: {exc}"}), 400
    finally:
        image_base64 = None
        garment_image_base64 = None
        clothes_mask_base64 = None
        segmentation_mask_base64 = None
        body.pop("image_base64", None)
        body.pop("garment_image_base64", None)

    log_anonymous_event(
        catalogue_id=item["id"],
        intent="VIRTUAL_TRYON",
        language=language,
        latency_ms=res.get("latency_ms", 0),
    )

    res["catalogue_item"] = item
    res["image_erased"] = True
    return jsonify(res), 200


@app.route("/api/tryon/fetch", methods=["POST", "OPTIONS"])
def api_tryon_fetch():
    """Fetch a completed diffusion output image into RAM base64 for comparison & download."""
    if request.method == "OPTIONS":
        return "", 200
    body = request.get_json(silent=True) or {}
    img_url = (body.get("url") or "").strip()
    if not img_url:
        return jsonify({"error": "Result URL is required."}), 400
    try:
        b64 = fetch_hf_result_as_base64(img_url, hf_token=os.environ.get("HF_TOKEN", "").strip())
        return jsonify({"preview_image_base64": b64})
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except Exception as exc:
        return jsonify({"error": f"Could not fetch generated try-on image: {exc}"}), 502


# ==================== Direct VTON & n8n Worker Endpoints ====================
@app.route("/api/tryon", methods=["POST", "OPTIONS"])
@app.route("/api/n8n/vton", methods=["POST", "OPTIONS"])
def api_tryon():
    """Dedicated in-memory saree/garment try-on endpoint (also called by n8n)."""
    if request.method == "OPTIONS":
        return "", 200

    body = request.get_json(silent=True) or {}
    image_base64 = body.get("image_base64")
    garment_image_base64 = body.get("garment_image_base64")
    garment_category = (body.get("garment_category") or "Saree").strip()
    garment_name = (body.get("garment_name") or "").strip()
    body_landmarks = body.get("body_landmarks")
    has_consent = bool(body.get("has_consent", False))
    catalogue_id = body.get("catalogue_id") or (body.get("catalogue_item") or {}).get("id")
    query = body.get("query", "")
    language = body.get("language", "kn-IN")

    if not has_consent:
        return jsonify({"error": "Customer consent is required before capture."}), 403
    if not image_base64:
        return jsonify({"error": "image_base64 is required."}), 400

    if garment_image_base64 and (not catalogue_id or catalogue_id == "CUSTOM-UPLOAD"):
        item = {
            "id": "CUSTOM-UPLOAD",
            "name": garment_name or f"Uploaded {garment_category}",
            "name_kn": garment_name or "ಅಪ್ಲೋಡ್ ಮಾಡಿದ ಉಡುಪು / ಸೀರೆ",
            "category": garment_category,
            "weave_type": f"Uploaded {garment_category}",
            "price_inr": 0,
            "cluster_origin": "Customer Upload",
        }
    else:
        item = _resolve_catalogue_item(catalogue_id, query)

    if not item:
        return jsonify({"error": "No catalogue item available."}), 404

    body_landmarks = body.get("body_landmarks")
    clothes_mask_base64 = body.get("clothes_mask_base64")
    arm_mask_base64 = body.get("arm_mask_base64")
    segmentation_mask_base64 = body.get("segmentation_mask_base64")
    try:
        result = run_virtual_tryon(
            image_base64,
            item,
            garment_image_base64=garment_image_base64,
            garment_category=item.get("category") or garment_category,
            body_landmarks=body_landmarks,
            clothes_mask_base64=clothes_mask_base64,
            arm_mask_base64=arm_mask_base64,
            segmentation_mask_base64=segmentation_mask_base64,
        )
    except VTONUnavailableError as exc:
        image_base64 = None
        garment_image_base64 = None
        return jsonify({"error": str(exc), "warnings": exc.warnings, "capabilities": exc.capabilities}), 503
    except Exception as exc:
        image_base64 = None
        garment_image_base64 = None
        return jsonify({"error": f"Invalid image or VTON processing failure: {exc}"}), 400
    image_base64 = None
    garment_image_base64 = None
    clothes_mask_base64 = None
    arm_mask_base64 = None
    segmentation_mask_base64 = None

    if request.path == "/api/tryon":
        log_anonymous_event(
            catalogue_id=item["id"],
            intent="VIRTUAL_TRYON",
            language=language,
            latency_ms=result["latency_ms"],
        )

    lang_info = SUPPORTED_LANGUAGES.get(language, SUPPORTED_LANGUAGES["kn-IN"])
    item_label = item.get("name_kn") if language == "kn-IN" and item.get("name_kn") else item["name"]
    reply = (
        f"ಇದು {item_label} ವರ್ಚುವಲ್ ಟ್ರೈ-ಆನ್ ಚಿತ್ರ (ಬೆಲೆ ₹{item['price_inr']})."
        if language == "kn-IN"
        else f"Here is your virtual try-on preview for {item['name']} (Rs.{item['price_inr']})."
    )
    return jsonify(
        {
            "reply": reply,
            "tts_lang": lang_info["tts"],
            "catalogue_item": item,
            "preview_image_base64": result["preview_image_base64"],
            "prompt_used": result["prompt_used"],
            "provider": result["provider"],
            "latency_ms": result["latency_ms"],
            "image_erased": True,
        }
    )


@app.route("/api/n8n/catalogue-lookup", methods=["POST"])
def api_n8n_catalogue_lookup():
    """Called by Layer 3 n8n Catalogue Scan ('What is this?') branch."""
    body = request.get_json(silent=True) or {}
    query = (body.get("query") or "").strip()
    catalogue_id = body.get("catalogue_id")
    language = body.get("language", "kn-IN")
    has_consent = bool(body.get("has_consent", False))
    image_base64 = body.get("image_base64") if has_consent else None
    catalogue = list_catalogue(active_only=True)
    if image_base64 and catalogue:
        scan_match = match_scanned_image_to_catalogue(image_base64, catalogue, query=query)
        item = (scan_match or {}).get("item") or _resolve_catalogue_item(catalogue_id, query)
    else:
        item = _resolve_catalogue_item(catalogue_id, query)
    reply = generate_retail_reply(
        query=query or "Tell me about this saree, weave, and cluster story.",
        intent="CATALOGUE_SCAN",
        language=language,
        catalogue=catalogue,
        selected_item=item,
        image_base64=image_base64,
    )
    image_base64 = None
    body.pop("image_base64", None)
    return jsonify({"reply": reply, "catalogue_item": item, "image_erased": True})


# ==================== Speech: ASR & TTS (8 Languages) ====================
@app.route("/api/asr", methods=["POST", "OPTIONS"])
def api_asr():
    if request.method == "OPTIONS":
        return "", 200
    if "audio" not in request.files:
        return jsonify({"error": "Multipart audio file is required."}), 400
    audio_file = request.files["audio"]
    language = request.form.get("language", "kn-IN")
    result = transcribe_audio_whisper(
        audio_file.read(),
        filename=audio_file.filename or "audio.webm",
        language_hint=language,
    )
    status = 200 if not result.get("error") else 502
    return jsonify(result), status


@app.route("/api/tts", methods=["GET", "OPTIONS"])
def api_tts():
    if request.method == "OPTIONS":
        return "", 200

    text = (request.args.get("text") or request.args.get("q") or "").strip()[:360]
    lang = (request.args.get("lang") or request.args.get("tl") or "kn").strip()
    if not text:
        return jsonify({"error": "text parameter is required"}), 400

    google_tts_url = (
        f"https://translate.google.com/translate_tts?ie=UTF-8"
        f"&tl={requests.utils.quote(lang)}&client=tw-ob&q={requests.utils.quote(text)}"
    )
    try:
        r = requests.get(
            google_tts_url,
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
                "Referer": "https://translate.google.com/",
            },
            timeout=6,
        )
        if not r.ok:
            return jsonify({"error": "TTS upstream error"}), r.status_code
        return Response(
            r.content,
            mimetype="audio/mpeg",
            headers={"Cache-Control": "public, max-age=86400"},
        )
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


# ==================== Session Privacy & Analytics ====================
@app.route("/api/session/erase", methods=["POST"])
def api_session_erase():
    body = request.get_json(silent=True) or {}
    session_id = (body.get("session_id") or "default").strip()
    ACTIVE_SESSIONS.pop(session_id, None)
    return jsonify(
        {
            "success": True,
            "session_id": session_id,
            "message": "Session state cleared; zero customer images stored.",
        }
    )


@app.route("/api/news", methods=["GET"])
def api_news():
    """Fetch live top headlines from Google News RSS (zero external proxy failure)."""
    lang = (request.args.get("lang") or "en-IN").split("-")[0].lower()
    hl = lang if lang in ("en", "kn", "hi", "ta", "te", "ml", "mr", "bn") else "en"
    rss_url = f"https://news.google.com/rss?hl={hl}-IN&gl=IN&ceid=IN:{hl}"
    backup = [
        "1. India advances regional AI and digital retail infrastructure",
        "2. Bengaluru technology hubs expand multilingual voice initiatives",
        "3. Karnataka handloom & silk clusters adopt digital tools",
        "4. Weather stays pleasant across Bengaluru today",
    ]
    try:
        r = requests.get(
            rss_url,
            headers={"User-Agent": "Mozilla/5.0"},
            timeout=5,
        )
        if r.ok:
            root = ET.fromstring(r.content)
            items = []
            for idx, item_el in enumerate(root.findall(".//item")[:4], start=1):
                title = (item_el.findtext("title") or "").strip()
                if " - " in title:
                    title = title.rsplit(" - ", 1)[0].strip()
                if len(title) > 68:
                    title = title[:65] + "..."
                if title:
                    items.append(f"{idx}. {title}")
            if items:
                return jsonify({"headlines": items})
    except Exception:
        pass
    return jsonify({"headlines": backup})


@app.route("/api/weather", methods=["GET"])
def api_weather():
    """Fetch live weather for smart mirror HUD via wttr.in."""
    city = (request.args.get("city") or "Bangalore").strip()
    try:
        r = requests.get(
            f"https://wttr.in/{requests.utils.quote(city)}?format=j1",
            headers={"User-Agent": "curl/8.0"},
            timeout=5,
        )
        if r.ok:
            cur = (r.json().get("current_condition") or [{}])[0]
            temp_c = cur.get("temp_C", "--")
            desc = ((cur.get("weatherDesc") or [{}])[0]).get("value", "Clear")
            return jsonify({"temp_c": temp_c, "desc": desc, "city": city.upper()})
    except Exception:
        pass
    return jsonify({"temp_c": "26", "desc": "Pleasant", "city": city.upper()})


@app.route("/api/analytics", methods=["GET"])
def api_analytics():
    return jsonify(get_analytics_summary())


@app.route("/api/analytics/csv", methods=["GET"])
def api_analytics_csv():
    summary = get_analytics_summary()
    out = io.StringIO()
    writer = csv.writer(out)
    writer.writerow(["event_id", "catalogue_id", "item_name", "intent", "language", "latency_ms", "created_at"])
    for row in summary["recent_events"]:
        writer.writerow(
            [
                row["id"],
                row["catalogue_id"] or "",
                row["item_name"],
                row["intent"],
                row["language"],
                row["latency_ms"],
                row["created_at"],
            ]
        )
    return Response(
        out.getvalue(),
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment; filename=voxai_anonymous_analytics.csv"},
    )


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    debug = os.environ.get("FLASK_DEBUG", "false").lower() == "true"
    print("=" * 64)
    print("  VOX AI — Kannada-First Handloom & Silk Smart Mirror Backend")
    print(f"  Mirror UI:       http://localhost:{port}/")
    print(f"  Retailer Portal: http://localhost:{port}/portal")
    print(f"  n8n Webhook:     {os.environ.get('N8N_WEBHOOK_URL', 'http://localhost:5678/webhook/vox-handloom-agent')}")
    print("=" * 64)
    app.run(host="0.0.0.0", port=port, debug=debug)
