"""
Multilingual LLM, Vision-Language (Styling Advisor), ASR (Whisper), and TTS Clients.
"""

import os
import re
import requests
from backend.languages import SUPPORTED_LANGUAGES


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


def _catalogue_summary_text(catalogue: list[dict]) -> str:
    lines = []
    for item in catalogue[:12]:
        lines.append(
            f"- [{item['id']}] {item['name']} | {item['weave_type']} | "
            f"Color: {item.get('color', '')} | Rs.{item.get('price_inr', 0)} | "
            f"Origin: {item.get('cluster_origin', '')}"
        )
    return "\n".join(lines)


def _call_groq(messages: list[dict], is_vision: bool = False, max_tokens: int = 220) -> str | None:
    api_key = os.environ.get("GROQ_API_KEY", "").strip()
    if not api_key:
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
                    "temperature": 0.5,
                },
                timeout=12,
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
    parts = [{"text": f"{system_prompt}\n\nCustomer request: {user_prompt}"}]
    if image_base64:
        raw_b64 = image_base64.split(",", 1)[1] if "," in image_base64 else image_base64
        parts.append({"inline_data": {"mime_type": "image/jpeg", "data": raw_b64}})
    try:
        resp = requests.post(url, json={"contents": [{"parts": parts}]}, timeout=12)
        if resp.ok:
            cands = resp.json().get("candidates", [])
            if cands:
                return cands[0]["content"]["parts"][0].get("text", "").strip()
    except Exception:
        pass
    return None


def generate_retail_reply(
    query: str,
    intent: str,
    language: str,
    catalogue: list[dict],
    selected_item: dict | None = None,
    image_base64: str | None = None,
    persona: str = "Jarvis",
) -> str:
    """
    Generate a concise, shop-grounded response in the customer's language and active persona (Jarvis / Lisa).
    Falls back to accurate local catalogue templates when offline / no API key set.
    """
    lang_info = SUPPORTED_LANGUAGES.get(language, SUPPORTED_LANGUAGES["kn-IN"])
    lang_name = lang_info["name"]
    persona_name = "Lisa" if str(persona).lower().strip() == "lisa" else "Jarvis"

    item_context = ""
    if selected_item:
        item_context = (
            f"Selected Item: {selected_item['name']} ({selected_item.get('name_kn', '')}), "
            f"Weave: {selected_item['weave_type']}, Price: Rs.{selected_item['price_inr']}, "
            f"Origin: {selected_item.get('cluster_origin', '')}. "
            f"Story: {selected_item.get('cluster_story', '')}"
        )

    system_prompt = (
        f"You are {persona_name}, the VOX AI handloom and silk smart mirror assistant in Karnataka. "
        f"CRITICAL: Reply ONLY in {lang_name} ({language}) in 2-3 clear spoken sentences. "
        f"Do not output reasoning tags or another language. Intent mode: {intent}. "
        f"Stay grounded in this shop catalogue:\n{_catalogue_summary_text(catalogue)}\n{item_context}"
    )

    reply = None
    if intent == "STYLING_ADVISOR" and image_base64:
        clean_b64 = image_base64 if image_base64.startswith("data:") else f"data:image/jpeg;base64,{image_base64}"
        vision_messages = [
            {"role": "system", "content": system_prompt},
            {
                "role": "user",
                "content": [
                    {
                        "type": "text",
                        "text": f"Customer asks: '{query}'. Suggest saree/garment styling, blouse color, jewelry, and drape tips in {lang_name}.",
                    },
                    {"type": "image_url", "image_url": {"url": clean_b64}},
                ],
            },
        ]
        reply = _call_groq(vision_messages, is_vision=True) or _call_gemini_text(system_prompt, query, image_base64)

    if not reply:
        text_messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": query or "Help me choose a handloom saree."},
        ]
        reply = _call_groq(text_messages, is_vision=False) or _call_gemini_text(system_prompt, query)

    if reply:
        return reply

    # Offline / zero-key grounded fallback response
    if selected_item:
        name = selected_item.get("name_kn") if language == "kn-IN" and selected_item.get("name_kn") else selected_item["name"]
        price = selected_item.get("price_inr", 0)
        weave = selected_item.get("weave_type", "Handloom")
        origin = selected_item.get("cluster_origin", "Karnataka")
        story = selected_item.get("cluster_story", "")
        if language == "kn-IN":
            if intent == "VIRTUAL_TRYON":
                return f"ಇದು {name} ({weave}), ಬೆಲೆ ₹{price}. ವರ್ಚುವಲ್ ಟ್ರೈ-ಆನ್ ಚಿತ್ರವನ್ನು ಪರದೆಯ ಮೇಲೆ ತೋರಿಸಲಾಗಿದೆ."
            if intent == "STYLING_ADVISOR":
                return f"{name} ಸೀರೆಗೆ ಕಾಂಟ್ರಾಸ್ಟ್ ಬ್ಲೌಸ್ ಮತ್ತು ಸಾಂಪ್ರದಾಯಿಕ ಚಿನ್ನದ ಆಭರಣಗಳು ತುಂಬಾ ಚೆನ್ನಾಗಿ ಒಪ್ಪುತ್ತವೆ. ಬೆಲೆ ₹{price}."
            return f"ಇದು {origin} ಮೂಲದ {name} ({weave}). ಬೆಲೆ ₹{price}. {story}"
        if intent == "VIRTUAL_TRYON":
            return f"Showing virtual try-on preview for {selected_item['name']} ({weave}), priced at Rs.{price}."
        if intent == "STYLING_ADVISOR":
            return f"For {selected_item['name']} ({weave}), pair with a contrast embroidered blouse and antique temple jewelry. Price is Rs.{price}."
        return f"This is {selected_item['name']} ({weave}) from {origin}, priced at Rs.{price}. {story}"

    if language == "kn-IN":
        return "ನಮ್ಮಲ್ಲಿ ಮೈಸೂರು ರೇಷ್ಮೆ, ಇಳಕಲ್, ಮೊಳಕಾಲ್ಮೂರು ಮತ್ತು ಉಡುಪಿ ಹತ್ತಿ ಸೀರೆಗಳು ಲಭ್ಯವಿವೆ. ಯಾವ ಸೀರೆಯನ್ನು ಟ್ರೈ ಮಾಡಲು ಇಷ್ಟಪಡುತ್ತೀರಿ?"
    return "We have GI-tagged Mysore Silk, Ilkal, Molakalmuru, and Udupi Cotton sarees available. Ask me to scan or try on any saree!"


def transcribe_audio_whisper(audio_bytes: bytes, filename: str = "audio.webm", language_hint: str = "kn") -> dict:
    """Transcribe shop-floor audio using Groq Whisper (IndicWhisper-compatible fallback)."""
    api_key = os.environ.get("GROQ_API_KEY", "").strip()
    if not api_key:
        return {"text": "", "error": "GROQ_API_KEY not configured for server ASR."}

    model = os.environ.get("GROQ_WHISPER_MODEL", "whisper-large-v3-turbo")
    lang_code = language_hint.split("-")[0].lower() if language_hint else "kn"
    try:
        resp = requests.post(
            "https://api.groq.com/openai/v1/audio/transcriptions",
            headers={"Authorization": f"Bearer {api_key}"},
            files={"file": (filename, audio_bytes, "audio/webm")},
            data={"model": model, "language": lang_code},
            timeout=15,
        )
        if resp.ok:
            return {"text": resp.json().get("text", "").strip(), "model": model}
        return {"text": "", "error": f"ASR upstream error ({resp.status_code})"}
    except Exception as exc:
        return {"text": "", "error": str(exc)}
