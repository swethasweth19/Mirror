"""
Multilingual LLM, Vision-Language, Catalogue Scan Vision Matcher,
Grounded Karnataka Weaver/Sericulture KB, ASR & TTS.
"""

from __future__ import annotations

import base64
import io
import os
import re
import requests
from PIL import Image
from backend.languages import SUPPORTED_LANGUAGES

KARNATAKA_WEAVER_AND_SILK_KB = """
FACTUAL REFERENCE ON WEAVERS, FAMOUS CLUSTERS & HOW SILK IS MADE:
1. Famous Karnataka & Indian Silk Weaving Hubs:
   - Mysuru (Mysore Silk, GI Tagged, KSIC): Famous worldwide for pure mulberry silk sarees woven with genuine 65% silver & 0.65% gold zari.
   - Ramanagara ("Silk City" of India): Asia's largest silk cocoon market and a major hub for mulberry silk reeling.
   - Siddlaghatta (Chikkaballapur) & Channapatna / Kanakapura: Renowned for high-quality cocoon reeling and filature raw silk yarn.
   - Doddaballapura (Bengaluru Rural): Major historic weaving cluster known for silk brocade and wedding sarees.
   - Ilkal (Bagalkot, North Karnataka, GI Tagged): Famous for cotton-silk sarees joined with a red-and-white Tope Teni pallu using the traditional Kondi loop technique and Kasuti embroidery.
   - Molakalmuru (Chitradurga, GI Tagged): Famous for three-shuttle pit-loom silk sarees with interlocking temple-spire (Gopura) borders.
   - Guledgudda (Bagalkot, GI Tagged): Famous for traditional Khana woven blouse/garment fabrics.
   - Udupi & Dakshina Kannada: Famous for breathable GI-tagged handloom cotton sarees.
   - Other renowned Indian handloom weavers: Kanchipuram (Tamil Nadu), Banaras/Varanasi (UP), Pochampally & Gadwal (Telangana), Dharmavaram (Andhra Pradesh), Paithani (Maharashtra), Baluchari & Tant (West Bengal), Kasavu (Kerala).
2. How Silk Is Made (Sericulture to Handloom):
   - Step 1 (Moriculture): Farmers grow fresh mulberry leaves (*Morus*) to feed silkworms.
   - Step 2 (Silkworm Rearing): *Bombyx mori* caterpillars eat mulberry leaves and spin a continuous natural fibroin protein filament (~800 to 1,200 meters) around themselves into a cocoon.
   - Step 3 (Stifling & Reeling): Cocoons are gently steamed/boiled to soften sericin gum so workers can unwind (reel) multiple fine filaments together into raw silk thread.
   - Step 4 (Twisting / Throwing & Degumming): Threads are twisted into strong warp (*tana*) and weft (*bana*) yarns and degummed for natural luster.
   - Step 5 (Dyeing): Silk yarn is dyed in vibrant natural or acid dyes.
   - Step 6 (Weaving): Skilled weavers interlace warp, weft, and metallic zari threads on traditional pit looms, fly-shuttle looms, or jacquard handlooms—taking several days to weeks per saree.
"""


def _get_text_models() -> list[str]:
    primary = os.environ.get("GROQ_TEXT_MODEL", "qwen/qwen3.8-27b")
    secondary = os.environ.get("GROQ_FAST_MODEL", "openai/gpt-oss-120b")
    models = [primary, secondary, "qwen/qwen3.8-27b", "openai/gpt-oss-20b"]
    return list(dict.fromkeys(m for m in models if m))


def _get_vision_models() -> list[str]:
    v = os.environ.get("GROQ_VISION_MODEL", "qwen/qwen3.8-27b")
    models = [v, "meta-llama/llama-4-scout-17b-16e-instruct"]
    return list(dict.fromkeys(m for m in models if m))


def _clean_llm_output(text: str) -> str:
    if not text:
        return ""
    cleaned = re.sub(r"<think>[\s\S]*?</think>", "", text, flags=re.IGNORECASE)
    return re.sub(r"\s+", " ", cleaned).strip()


def _call_groq(messages: list[dict], is_vision: bool = False, max_tokens: int = 550) -> str | None:
    api_key = os.environ.get("GROQ_API_KEY", "").strip()
    if not api_key or api_key.startswith("your_"):
        return None
    pool = _get_vision_models() if is_vision else _get_text_models()
    for model in pool:
        try:
            resp = requests.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {api_key}",
                },
                json={
                    "model": model,
                    "messages": messages,
                    "max_tokens": max_tokens,
                    "temperature": 0.45,
                },
                timeout=14,
            )
            if resp.ok:
                data = resp.json()
                msg = data["choices"][0]["message"]
                text = _clean_llm_output(msg.get("content") or "")
                if text:
                    return text
            if resp.status_code in (400, 404, 429):
                continue
            break
        except Exception:
            continue
    return None


def _call_gemini_text(system_prompt: str, user_prompt: str, image_base64: str | None = None) -> str | None:
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        return None
    model = os.environ.get("GEMINI_TEXT_MODEL", "gemini-2.0-flash")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    parts = [{"text": f"{system_prompt}\n\nUser question: {user_prompt}"}]
    if image_base64:
        raw_b64 = image_base64.split(",", 1)[1] if "," in image_base64 else image_base64
        parts.append({"inline_data": {"mime_type": "image/jpeg", "data": raw_b64}})
    try:
        resp = requests.post(url, json={"contents": [{"parts": parts}]}, timeout=12)
        if resp.ok:
            cands = resp.json().get("candidates", [])
            if cands:
                return _clean_llm_output(cands[0]["content"]["parts"][0].get("text", ""))
    except Exception:
        pass
    return None


def _format_catalogue_context(catalogue: list[dict], limit: int = 12) -> str:
    """Format live SQLite inventory concisely for grounded LLM recommendations & sales QA."""
    if not catalogue:
        return "No active catalogue items currently stocked."
    lines = []
    for item in catalogue[:limit]:
        stock_txt = (
            f"In stock ({item.get('stock_qty', 5)} pcs)"
            if int(item.get("in_stock", 1)) == 1
            else "Out of stock"
        )
        lines.append(
            f"- [{item.get('id')}] {item.get('name')} | Category: {item.get('category', 'Saree')} | "
            f"Weave: {item.get('weave_type')} | Fabric: {item.get('fabric') or item.get('weave_type')} | "
            f"Color: {item.get('color')} | Occasion: {item.get('occasion', 'Wedding, Festive')} | "
            f"Price: Rs.{item.get('price_inr', 0)} | {stock_txt} | Origin: {item.get('cluster_origin')}"
        )
    return "\n".join(lines)


def _hex_to_rgb(hex_str: str | None) -> tuple[int, int, int]:
    h = (hex_str or "").lstrip("#")
    if len(h) == 6:
        try:
            return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))
        except ValueError:
            pass
    return (155, 27, 48)


def match_scanned_image_to_catalogue(
    image_base64: str | None,
    catalogue: list[dict],
    query: str = "",
) -> dict | None:
    """
    Identify the closest catalogue garment from a camera scan frame using:
      1. VLM catalogue ID / weave recognition when an API key is configured, and/or
      2. Dominant central garment RGB color similarity against `catalogue[i].primary_hex`.
    Returns `{ item, confidence, detected_rgb, method }` or None.
    """
    if not catalogue:
        return None

    # First check if VLM can directly identify the weave/SKU from the live frame
    if image_base64:
        clean_b64 = image_base64 if image_base64.startswith("data:") else f"data:image/jpeg;base64,{image_base64}"
        inv_text = "\n".join(f"{it['id']}: {it['name']} ({it.get('color','')}, {it.get('weave_type','')})" for it in catalogue[:15])
        vlm_id_msg = [
            {
                "role": "system",
                "content": (
                    "You are a garment scanner. Match the visible saree/garment in the image to the closest item ID "
                    "from the shop catalogue below. Reply ONLY with the exact ID (e.g. SAREE-MYS-001) or NONE.\n" + inv_text
                ),
            },
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": f"Identify which catalogue item matches this saree/garment. Hint: '{query}'"},
                    {"type": "image_url", "image_url": {"url": clean_b64}},
                ],
            },
        ]
        vlm_out = _call_groq(vlm_id_msg, is_vision=True, max_tokens=40)
        if vlm_out:
            for it in catalogue:
                if it["id"].upper() in vlm_out.upper():
                    return {"item": it, "confidence": 0.92, "method": "vlm_catalogue_match"}

        # Fallback: local dominant garment center-region RGB color match (runs offline in RAM)
        try:
            raw_b64 = image_base64.split(",", 1)[1] if "," in image_base64 else image_base64
            img = Image.open(io.BytesIO(base64.b64decode(raw_b64))).convert("RGB")
            w, h = img.size
            crop = img.crop((int(w * 0.28), int(h * 0.32), int(w * 0.72), int(h * 0.78)))
            crop.thumbnail((64, 64))
            pixels = list(crop.getdata())
            # Prefer vivid pixels if available, else median RGB
            vivid = [p for p in pixels if max(p) - min(p) > 25]
            sample = vivid if len(vivid) >= 15 else pixels
            avg_r = sum(p[0] for p in sample) / max(len(sample), 1)
            avg_g = sum(p[1] for p in sample) / max(len(sample), 1)
            avg_b = sum(p[2] for p in sample) / max(len(sample), 1)
            img.close()

            best_item = None
            best_dist = 1e9
            for it in catalogue:
                pr, pg, pb = _hex_to_rgb(it.get("primary_hex"))
                dist = ((avg_r - pr) ** 2 + (avg_g - pg) ** 2 + (avg_b - pb) ** 2) ** 0.5
                if dist < best_dist:
                    best_dist = dist
                    best_item = it
            if best_item:
                conf = round(max(0.45, min(0.88, 1.0 - best_dist / 360.0)), 2)
                return {
                    "item": best_item,
                    "confidence": conf,
                    "detected_rgb": [int(avg_r), int(avg_g), int(avg_b)],
                    "method": "color_palette_match",
                }
        except Exception:
            pass

    return {"item": catalogue[0], "confidence": 0.5, "method": "catalogue_default"}


def _offline_grounded_fallback(
    query: str,
    language: str,
    intent: str,
    item: dict | None,
    catalogue: list[dict],
) -> str:
    """Grounded multilingual fallback using SQLite catalogue + Karnataka Silk KB when LLMs are unreachable."""
    q = (query or "").lower()

    if any(k in q for k in ("how silk", "silk is made", "silkworm", "cocoon", "sericulture", "reeling", "ರೇಷ್ಮೆ ಹೇಗೆ", "रेशम कैसे")):
        if language == "kn-IN":
            return (
                "ರೇಷ್ಮೆ ತಯಾರಿಕೆ 6 ಹಂತಗಳಲ್ಲಿ ನಡೆಯುತ್ತದೆ: ಮೊದಲು ಹಿಪ್ಪುನೇರಳೆ ಎಲೆಗಳಿಂದ ರೇಷ್ಮೆ ಹುಳುಗಳನ್ನು ಸಾಕಲಾಗುತ್ತದೆ. "
                "ಹುಳುಗಳು ಗೂಡು (ಕೊಕೂನ್) ಕಟ್ಟಿದ ನಂತರ ಅವುಗಳನ್ನು ಬೇಯಿಸಿ ದಾರವನ್ನು ತೆಗೆಯಲಾಗುತ್ತದೆ (ರೀಲಿಂಗ್), "
                "ನಂತರ ದಾರಕ್ಕೆ ಬಣ್ಣ ಹಾಕಿ ಕೈಮಗ್ಗದಲ್ಲಿ ಚಿನ್ನದ ಜರಿಯೊಂದಿಗೆ ಸೀರೆಯಾಗಿ ನೇಯಲಾಗುತ್ತದೆ."
            )
        return (
            "Silk making begins with sericulture: Bombyx mori silkworms feed on mulberry leaves and spin cocoons of continuous silk filament. "
            "The cocoons are gently boiled to loosen natural gum, reeled into raw yarn, twisted, dyed in vibrant colors, and woven on handlooms with zari into sarees."
        )

    if any(k in q for k in ("weaver", "weavers", "viver", "cluster", "ramanagara", "doddaballapura", "ನೇಕಾರ")) and not item:
        if language == "kn-IN":
            return (
                "ಕರ್ನಾಟಕದ ಪ್ರಮುಖ ರೇಷ್ಮೆ ಮತ್ತು ಕೈಮಗ್ಗ ಕೇಂದ್ರಗಳು: ಮೈಸೂರು (ಮೈಸೂರು ಸಿಲ್ಕ್), ರಾಮನಗರ (ಸಿಲ್ಕ್ ಸಿಟಿ), "
                "ಶಿಡ್ಲಘಟ್ಟ, ದೊಡ್ಡಬಳ್ಳಾಪುರ, ಇಳಕಲ್ (ಬಾಗಲಕೋಟೆ), ಮೊಳಕಾಲ್ಮೂರು (ಚಿತ್ರದುರ್ಗ), ಗುಳೇದಗುಡ್ಡ ಮತ್ತು ಉಡುಪಿ."
            )
        return (
            "Karnataka's renowned silk and handloom weaving hubs are Mysuru (GI-tagged Mysore Silk), Ramanagara (Silk City cocoon market), "
            "Siddlaghatta, Doddaballapura, Ilkal (Bagalkot), Molakalmuru (Chitradurga), Guledgudda Khana, and Udupi Cotton."
        )

    # Occasion / budget / list recommendation fallback from live SQLite catalogue
    if catalogue and any(k in q for k in ("wedding", "festival", "festive", "party", "daily", "office", "summer", "under", "list", "show all", "available", "options", "ಮದುವೆ", "ಹಬ್ಬ")):
        matched = catalogue
        for occ in ("wedding", "bridal", "festival", "festive", "party", "daily", "office", "summer", "casual"):
            if occ in q:
                sub = [c for c in catalogue if occ in (c.get("occasion") or "").lower()]
                if sub:
                    matched = sub
                    break
        summary = ", ".join(f"{c['name']} (Rs.{c['price_inr']})" for c in matched[:3])
        if language == "kn-IN":
            kn_sum = ", ".join(f"{c.get('name_kn') or c['name']} (₹{c['price_inr']})" for c in matched[:3])
            return f"ನಮ್ಮ ಅಂಗಡಿಯಲ್ಲಿ ಈ ಸುಂದರ ಸೀರೆಗಳು ಲಭ್ಯವಿವೆ: {kn_sum}. ಯಾವುದನ್ನು ಟ್ರೈ ಮಾಡಲು ಬಯಸುತ್ತೀರಿ?"
        return f"From our live shop catalogue, I recommend: {summary}. Say 'Try on' with any saree name to preview it on you!"

    if item:
        name_kn = item.get("name_kn") or item["name"]
        name_en = item["name"]
        price = item.get("price_inr", 0)
        weave = item.get("weave_type", "Handloom")
        fabric = item.get("fabric") or weave
        color = item.get("color", "")
        origin = item.get("cluster_origin", "Karnataka")
        story = item.get("cluster_story", "")
        stock_ok = int(item.get("in_stock", 1)) == 1
        stock_en = f"in stock ({item.get('stock_qty', 5)} pieces available)" if stock_ok else "currently out of stock"
        stock_kn = "ಸ್ಟಾಕ್‌ನಲ್ಲಿ ಲಭ್ಯವಿದೆ" if stock_ok else "ಪ್ರಸ್ತುತ ಸ್ಟಾಕ್ ಇಲ್ಲ"

        if intent == "VIRTUAL_TRYON":
            if language == "kn-IN":
                return f"ನಿಮ್ಮ ಮುಖವನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿಸಿ {name_kn} ({weave}, ₹{price}) ವರ್ಚುವಲ್ ಟ್ರೈ-ಆನ್ ತೋರಿಸಲಾಗಿದೆ."
            return f"Here is your face-protected virtual try-on preview for {name_en} ({weave}, Rs.{price})."

        if intent == "STYLING_ADVISOR":
            if language == "kn-IN":
                return (
                    f"{name_kn} ({color}) ಸೀರೆಗೆ ಚಿನ್ನದ ಅಥವಾ ಕಾಂಟ್ರಾಸ್ಟ್ ಕಸೂತಿ ಬ್ಲೌಸ್ ಮತ್ತು ಸಾಂಪ್ರದಾಯಿಕ ಟೆಂಪಲ್ ಆಭರಣಗಳು ತುಂಬಾ ಚೆನ್ನಾಗಿ ಒಪ್ಪುತ್ತವೆ. "
                    f"ಇದು {item.get('occasion', 'ಮದುವೆ ಮತ್ತು ಹಬ್ಬದ')} ಸಂದರ್ಭಗಳಿಗೆ ಸೂಕ್ತವಾಗಿದೆ (ಬೆಲೆ ₹{price})."
                )
            return (
                f"For {name_en} ({color}, {fabric}), pair it with a contrast embroidered blouse, antique temple gold jewelry, "
                f"and neatly pinned Nivi pleats. Ideal for {item.get('occasion', 'weddings and festive occasions')}, priced at Rs.{price}."
            )

        if intent == "CATALOGUE_SCAN":
            if language == "kn-IN":
                return f"ಇದು {origin} ಮೂಲದ {name_kn} ({weave}, {fabric}). ಬೆಲೆ ₹{price}, {stock_kn}. {story}"
            return f"Identified {name_en} ({weave}, {fabric}) woven in {origin}. Priced at Rs.{price}, {stock_en}. {story}"

        # SALES_ASSISTANT with selected item
        if language == "kn-IN":
            return f"{name_kn} ({weave}, {fabric}) ಬೆಲೆ ₹{price} ಮತ್ತು {stock_kn}. ಮೂಲ: {origin}. {story}"
        if language == "hi-IN":
            return f"{name_en} ({weave}, {fabric}) की कीमत ₹{price} है और यह अभी उपलब्ध है। उत्पत्ति: {origin}।"
        return f"{name_en} is crafted in {fabric} ({weave}) from {origin}, priced at Rs.{price}, and is {stock_en}. {story}"

    if language == "kn-IN":
        return "ನಮ್ಮಲ್ಲಿ ಮೈಸೂರು ರೇಷ್ಮೆ, ಇಳಕಲ್, ಮೊಳಕಾಲ್ಮೂರು ಮತ್ತು ಉಡುಪಿ ಹತ್ತಿ ಸೀರೆಗಳು ಲಭ್ಯವಿವೆ. ಯಾವ ಸೀರೆಯನ್ನು ಟ್ರೈ ಮಾಡಲಿ?"
    return "We stock GI-tagged Mysore Silk, Ilkal, Molakalmuru, Doddaballapura, and Udupi Cotton sarees. Ask for prices, styling advice, or say Try On!"


def generate_retail_reply(
    query: str,
    intent: str,
    language: str,
    catalogue: list[dict],
    selected_item: dict | None = None,
    image_base64: str | None = None,
    persona: str = "Jarvis",
    sentiment_info: dict | None = None,
) -> str:
    """
    Generate a concise, catalogue-grounded, sentiment-aware reply strictly in `language`.
    """
    lang_info = SUPPORTED_LANGUAGES.get(language, SUPPORTED_LANGUAGES["kn-IN"])
    lang_name = lang_info["name"]
    persona_name = "Lisa" if str(persona).lower().strip() == "lisa" else "Jarvis"
    tone = (sentiment_info or {}).get("tone_instruction", "Respond warmly and clearly.")

    catalogue_ctx = _format_catalogue_context(catalogue)
    item_context = "No specific saree selected yet."
    if selected_item and selected_item.get("name"):
        in_stk = "In Stock" if int(selected_item.get("in_stock", 1)) == 1 else "Out of Stock"
        item_context = (
            f"Currently selected item: [{selected_item.get('id')}] {selected_item.get('name')} "
            f"(Category: {selected_item.get('category', 'Saree')}, Weave: {selected_item.get('weave_type', '')}, "
            f"Fabric: {selected_item.get('fabric', '')}, Color: {selected_item.get('color', '')}, "
            f"Price: Rs.{selected_item.get('price_inr', 0)}, {in_stk}, "
            f"Occasion: {selected_item.get('occasion', '')}, Origin: {selected_item.get('cluster_origin', '')}). "
            f"Story: {selected_item.get('cluster_story', '')}"
        )

    system_prompt = (
        f"You are {persona_name}, the VOX AI Smart Mirror retail assistant for a Karnataka handloom & silk saree showroom. "
        f"STRICT RULE 1: Reply ONLY in {lang_name} ({language}). Never mix languages unless the customer used a saree proper noun. "
        f"STRICT RULE 2: Do NOT output <think> tags or markdown bullet spam. Answer in 2-4 natural, helpful spoken sentences. "
        f"STRICT RULE 3: Only quote prices, fabrics, stock availability, and weaves from the LIVE SHOP CATALOGUE below; never invent prices or products. "
        f"Customer sentiment tone guidance: {tone}\n"
        f"Intent: {intent}\n"
        f"{item_context}\n\n"
        f"LIVE SHOP CATALOGUE:\n{catalogue_ctx}\n\n"
        f"HANDLOOM & SERICULTURE KNOWLEDGE BASE:\n{KARNATAKA_WEAVER_AND_SILK_KB}"
    )

    reply = None
    if intent in ("STYLING_ADVISOR", "CATALOGUE_SCAN") and image_base64:
        clean_b64 = image_base64 if image_base64.startswith("data:") else f"data:image/jpeg;base64,{image_base64}"
        task_prompt = (
            f"Customer asks: '{query}'. Inspect the mirror image and recommend matching sarees, blouse colors, and jewelry from the LIVE SHOP CATALOGUE ONLY in {lang_name}."
            if intent == "STYLING_ADVISOR"
            else f"Customer asks: '{query}'. Identify the saree/garment shown in the camera image, match it to the LIVE SHOP CATALOGUE (weave, fabric, origin, price, availability), and answer ONLY in {lang_name}."
        )
        vision_messages = [
            {"role": "system", "content": system_prompt},
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": task_prompt},
                    {"type": "image_url", "image_url": {"url": clean_b64}},
                ],
            },
        ]
        reply = _call_groq(vision_messages, is_vision=True) or _call_gemini_text(system_prompt, task_prompt, image_base64)

    if not reply:
        text_messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": query or "Help me explore your handloom sarees."},
        ]
        reply = _call_groq(text_messages, is_vision=False) or _call_gemini_text(system_prompt, query)

    if reply:
        return reply

    return _offline_grounded_fallback(query, language, intent, selected_item, catalogue)


WHISPER_LANG_TO_BCP47 = {
    "kannada": "kn-IN",
    "kn": "kn-IN",
    "telugu": "te-IN",
    "te": "te-IN",
    "hindi": "hi-IN",
    "hi": "hi-IN",
    "tamil": "ta-IN",
    "ta": "ta-IN",
    "malayalam": "ml-IN",
    "ml": "ml-IN",
    "marathi": "mr-IN",
    "mr": "mr-IN",
    "bengali": "bn-IN",
    "bn": "bn-IN",
    "english": "en-IN",
    "en": "en-IN",
}


def transcribe_audio_whisper(audio_bytes: bytes, filename: str = "audio.webm", language_hint: str = "auto") -> dict:
    """Transcribe shop-floor multilingual audio using Groq Whisper (supports auto-detect or language hint)."""
    api_key = os.environ.get("GROQ_API_KEY", "").strip()
    if not api_key or api_key.startswith("your_"):
        return {"text": "", "error": "GROQ_API_KEY not configured for server ASR."}

    model = os.environ.get("GROQ_WHISPER_MODEL", "whisper-large-v3-turbo")
    data_payload = {"model": model, "response_format": "verbose_json"}
    if language_hint and language_hint.lower() != "auto":
        data_payload["language"] = language_hint.split("-")[0].lower()

    try:
        resp = requests.post(
            "https://api.groq.com/openai/v1/audio/transcriptions",
            headers={"Authorization": f"Bearer {api_key}"},
            files={"file": (filename, audio_bytes, "audio/webm")},
            data=data_payload,
            timeout=15,
        )
        if resp.ok:
            res_json = resp.json()
            raw_lang = (res_json.get("language") or "").lower().strip()
            detected_bcp47 = WHISPER_LANG_TO_BCP47.get(raw_lang)
            return {
                "text": (res_json.get("text") or "").strip(),
                "detected_language": detected_bcp47,
                "model": model,
            }
        return {"text": "", "error": f"ASR upstream error ({resp.status_code})"}
    except Exception as exc:
        return {"text": "", "error": str(exc)}
