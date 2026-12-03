"""
Multilingual LLM, Vision-Language, Grounded Karnataka Weaver/Sericulture KB, ASR & TTS.
"""

import os
import re
import requests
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
                return cands[0]["content"]["parts"][0].get("text", "").strip()
    except Exception:
        pass
    return None


def _offline_weaver_or_general_fallback(query: str, language: str, intent: str, item: dict | None) -> str:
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

    if any(k in q for k in ("weaver", "weavers", "viver", "famous", "cluster", "handloom", "mysore", "ilkal", "ramanagara", "doddaballapura", "molakalmuru", "ನೇಯ್ಗೆ", "ನೇಕಾರ")):
        if language == "kn-IN":
            return (
                "ಕರ್ನಾಟಕದ ಪ್ರಮುಖ ರೇಷ್ಮೆ ಮತ್ತು ಕೈಮಗ್ಗ ಕೇಂದ್ರಗಳು: ಮೈಸೂರು (ಮೈಸೂರು ಸಿಲ್ಕ್), ರಾಮನಗರ (ರೇಷ್ಮೆ ಗೂಡು ಮಾರುಕಟ್ಟೆ - ಸಿಲ್ಕ್ ಸಿಟಿ), "
                "ಶಿಡ್ಲಘಟ್ಟ, ದೊಡ್ಡಬಳ್ಳಾಪುರ, ಇಳಕಲ್ (ಬಾಗಲಕೋಟೆ), ಮೊಳಕಾಲ್ಮೂರು (ಚಿತ್ರದುರ್ಗ), ಗುಳೇದಗುಡ್ಡ ಮತ್ತು ಉಡುಪಿ."
            )
        return (
            "Karnataka's most famous silk and handloom weaving hubs are Mysuru (GI-tagged Mysore Silk), Ramanagara (Silk City cocoon hub), "
            "Siddlaghatta, Doddaballapura, Ilkal (Bagalkot's Tope Teni & Kasuti weave), Molakalmuru (temple-border silk), Guledgudda Khana, and Udupi Cotton."
        )

    if item and intent == "VIRTUAL_TRYON":
        if language == "kn-IN":
            return "ನಿಮ್ಮ ಮುಖವನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿಸಿ ವರ್ಚುವಲ್ ಟ್ರೈ-ಆನ್ ತೋರಿಸಲಾಗಿದೆ."
        return "Here is your face-protected virtual try-on preview!"

    if language == "kn-IN":
        return "ನಾನು ನಿಮಗೆ ಸುದ್ದಿ, ಹವಾಮಾನ, ರೇಷ್ಮೆ ತಯಾರಿಕೆ, ನೇಕಾರರ ಮಾಹಿತಿ ಅಥವಾ ಡ್ರೆಸ್ ಟ್ರೈ-ಆನ್ ಕುರಿತು ಸಹಾಯ ಮಾಡಬಲ್ಲೆ."
    return "I can answer questions about silk making, famous handloom weavers, headlines, weather, outfit styling, and virtual dress try-on!"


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
    Generate a concise, accurate, sentiment-aware reply strictly in `language`.
    """
    lang_info = SUPPORTED_LANGUAGES.get(language, SUPPORTED_LANGUAGES["kn-IN"])
    lang_name = lang_info["name"]
    persona_name = "Lisa" if str(persona).lower().strip() == "lisa" else "Jarvis"
    tone = (sentiment_info or {}).get("tone_instruction", "Respond warmly and clearly.")

    item_context = ""
    if selected_item and selected_item.get("name"):
        item_context = f"Active uploaded garment: {selected_item.get('name')} ({selected_item.get('category', 'Dress/Saree')})."

    system_prompt = (
        f"You are {persona_name}, the intelligent VOX AI Smart Mirror assistant. "
        f"STRICT RULE 1: Reply ONLY in {lang_name} ({language}). Never mix two languages in one reply. "
        f"STRICT RULE 2: Do NOT output <think> tags. Answer in 2-4 clear, helpful spoken sentences. "
        f"Customer sentiment tone guidance: {tone} "
        f"Intent: {intent}. {item_context}\n"
        f"Use this verified reference whenever asked about weavers, handloom clusters, or how silk is made:\n"
        f"{KARNATAKA_WEAVER_AND_SILK_KB}"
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
                        "text": f"User asks: '{query}'. Critique the outfit in the mirror photo and suggest color harmony or styling tips ONLY in {lang_name}.",
                    },
                    {"type": "image_url", "image_url": {"url": clean_b64}},
                ],
            },
        ]
        reply = _call_groq(vision_messages, is_vision=True) or _call_gemini_text(system_prompt, query, image_base64)

    if not reply:
        text_messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": query or "Hello"},
        ]
        reply = _call_groq(text_messages, is_vision=False) or _call_gemini_text(system_prompt, query)

    if reply:
        return reply

    return _offline_weaver_or_general_fallback(query, language, intent, selected_item)


def transcribe_audio_whisper(audio_bytes: bytes, filename: str = "audio.webm", language_hint: str = "kn") -> dict:
    """Transcribe shop-floor audio using Groq Whisper."""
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
