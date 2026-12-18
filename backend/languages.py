"""
Language Identification (8 Languages, Kannada-First) & Retail Intent Classifier.

Supports the 8 proposal languages:
  kn-IN (Kannada - default), te-IN (Telugu), hi-IN (Hindi), ta-IN (Tamil),
  ml-IN (Malayalam), mr-IN (Marathi), bn-IN (Bengali), en-IN (English)

Routes queries into the 4 Layer-3 n8n branches:
  VIRTUAL_TRYON | STYLING_ADVISOR | CATALOGUE_SCAN | SALES_ASSISTANT
"""

from __future__ import annotations

import os
import re
import time
import requests

SUPPORTED_LANGUAGES = {
    "kn-IN": {
        "name": "Kannada",
        "native": "ಕನ್ನಡ",
        "tts": "kn",
        "whisper": "kn",
        "greeting": "ನಮಸ್ಕಾರ! ನಾನು ವೋಕ್ಸ್ AI ಸ್ಮಾರ್ಟ್ ಮಿರರ್. ಇಂದು ನಿಮಗೆ ಯಾವ ಸೀರೆ ತೋರಿಸಲಿ?",
        "consent_prompt": "ವರ್ಚುವಲ್ ಟ್ರೈ-ಆನ್ ಗಾಗಿ ನಿಮ್ಮ ಫೋಟೋವನ್ನು ತಾತ್ಕಾಲಿಕವಾಗಿ ಸ್ಕ್ಯಾನ್ ಮಾಡಲೇ? ಸೆಷನ್ ಮುಗಿದ ತಕ್ಷಣ ಫೋಟೋ ಅಳಿಸಲಾಗುತ್ತದೆ.",
    },
    "te-IN": {
        "name": "Telugu",
        "native": "తెలుగు",
        "tts": "te",
        "whisper": "te",
        "greeting": "నమస్కారం! నేను వోక్స్ AI స్మార్ట్ మిర్రర్. ఈ రోజు మీకు ఏ చీర చూపించమంటారు?",
        "consent_prompt": "వర్చువల్ ట్రై-ఆన్ కోసం మీ ఫోటోను తాత్కాలికంగా స్కాన్ చేయవచ్చా? సెషన్ తర్వాత వెంటనే తొలగించబడుతుంది.",
    },
    "hi-IN": {
        "name": "Hindi",
        "native": "हिन्दी",
        "tts": "hi",
        "whisper": "hi",
        "greeting": "नमस्ते! मैं वॉक्स AI स्मार्ट मिरर हूँ। आज आप कौन सी साड़ी देखना चाहेंगी?",
        "consent_prompt": "क्या मैं वर्चुअल ट्राई-ऑन के लिए आपकी फोटो अस्थायी रूप से स्कैन करूँ? सत्र के बाद फोटो तुरंत मिटा दी जाएगी।",
    },
    "ta-IN": {
        "name": "Tamil",
        "native": "தமிழ்",
        "tts": "ta",
        "whisper": "ta",
        "greeting": "வணக்கம்! நான் வோக்ஸ் AI ஸ்மார்ட் மिरர். இன்று எந்த சேலையை முயற்சி செய்ய விரும்புகிறீர்கள்?",
        "consent_prompt": "விர்ச்சுவல் ட்ரை-ஆனுக்காக உங்கள் புகைப்படத்தை தற்காலிகமாக ஸ்கேன் செய்யலாமா? அமர்வு முடிந்ததும் உடனே நீக்கப்படும்.",
    },
    "ml-IN": {
        "name": "Malayalam",
        "native": "മലയാളം",
        "tts": "ml",
        "whisper": "ml",
        "greeting": "നമസ്കാരം! ഞാൻ വോക്സ് AI സ്മാർട്ട് മിറർ ആണ്. ഇന്ന് ഏത് സാരിയാണ് നോക്കേണ്ടത്?",
        "consent_prompt": "വെർച്വൽ ട്രൈ-ഓണിനായി നിങ്ങളുടെ ഫോട്ടോ താൽക്കാലികമായി സ്കാൻ ചെയ്യട്ടെ? സെഷൻ കഴിഞ്ഞാലുടൻ ഫോട്ടോ നീക്കം ചെയ്യും.",
    },
    "mr-IN": {
        "name": "Marathi",
        "native": "मराठी",
        "tts": "mr",
        "whisper": "mr",
        "greeting": "नमस्कार! मी व्हॉक्स AI स्मार्ट मिरर आहे. आज तुम्हाला कोणती साडी पाहायची आहे?",
        "consent_prompt": "व्हर्च्युअल ट्राय-ऑनसाठी तुमचा फोटो तात्पुरता स्कॅन करू का? सेशननंतर फोटो लगेच काढून टाकला जाईल.",
    },
    "bn-IN": {
        "name": "Bengali",
        "native": "বাংলা",
        "tts": "bn",
        "whisper": "bn",
        "greeting": "নমস্কার! আমি ভক্স AI স্মার্ট মিরর। আজ কোন শাড়িটি দেখতে চান?",
        "consent_prompt": "ভার্চুয়াল ট্রাই-অনের জন্য আপনার ছবি সাময়িকভাবে স্ক্যান করব কি? সেশন শেষেই ছবি মুছে ফেলা হবে।",
    },
    "en-IN": {
        "name": "English",
        "native": "English",
        "tts": "en",
        "whisper": "en",
        "greeting": "Namaskara! I am Vox AI, your handloom smart mirror. Which saree would you like to try today?",
        "consent_prompt": "May I capture a temporary frame for virtual try-on? Your image stays in memory only and is erased after this session.",
    },
}

# Note: Do NOT put generic retail words like "saree" or "silk" into a single language's hints;
# keep only genuinely language-specific Romanized tokens so English & code-mixed queries work cleanly.
ROMANIZED_LANG_HINTS = {
    "kn-IN": [
        "nange", "nanage", "hege", "eshtu", "torsi", "torisi", "hakolli", "nodona",
        "beeku", "beku", "seere", "sire", "reshme", "chennagide", "yaavudu",
        "chennagirutta", "madbeku", "mele", "ee", "namaskara", "kodu", "heli",
    ],
    "te-IN": [
        "naaku", "ela", "entha", "chupinchu", "cheera", "pattucheera", "bagundi",
        "vesukoni", "choodali", "kavali", "cheppandi", "namaskaram",
    ],
    "hi-IN": [
        "mujhe", "kaise", "kitna", "dikhao", "pehna", "pehen", "lag", "rahi",
        "batao", "chahiye", "kaunsi", "kaisi", "saadi", "namaste", "achha",
    ],
    "ta-IN": [
        "enakku", "eppadi", "evvalavu", "kaattu", "pudavai", "pattu", "nalla",
        "venum", "sollunga", "vanakkam", "irukku",
    ],
    "ml-IN": [
        "enikku", "engane", "ethra", "kanikku", "nannayi", "venam", "undo",
        "parayoo", "namaskaram",
    ],
    "mr-IN": [
        "mala", "kasa", "kashi", "kiti", "dakhva", "sadi", "chhan", "pahije",
        "kuthli", "aahe",
    ],
    "bn-IN": [
        "amar", "kemon", "koto", "dekhao", "shari", "bhalo", "chai", "kothakar",
        "nomoshkar", "achen",
    ],
    "en-IN": [
        "what", "which", "where", "price", "cost", "show", "suggest", "recommend",
        "wedding", "wear", "match", "blouse", "available", "cotton", "please",
    ],
}

MARATHI_DEVANAGARI_HINTS = (
    "साडी", "साडीची", "किंमत", "दाखवा", "कशी", "दिसेल", "माझ्यावर",
    "कोणती", "कोणत्या", "पैठणी", "मराठी", "हातमाग", "मला", "आहे",
)

LANGUAGE_ALIASES = {
    "kn-IN": ("kannada", "kannad", "ಕನ್ನಡ"),
    "te-IN": ("telugu", "thelungu", "తెలుగు"),
    "hi-IN": ("hindi", "hindhi", "हिन्दी", "हिंदी"),
    "ta-IN": ("tamil", "tamizh", "thamil", "தமிழ்"),
    "ml-IN": ("malayalam", "മലയാളം"),
    "mr-IN": ("marathi", "मराठी"),
    "bn-IN": ("bengali", "bangla", "বাংলা"),
    "en-IN": ("english", "ಇಂಗ್ಲಿಷ್", "अंग्रेजी"),
}


def parse_language_switch_command(text: str) -> str | None:
    """
    Detect explicit language-switch commands (e.g. 'Switch to Tamil', 'Speak in Kannada',
    'हिंदी में बात करो', or bare 'Kannada' / 'ಕನ್ನಡ'), while NOT triggering on fabric
    questions like 'Show me Bengali Tant sarees'.
    """
    raw = (text or "").strip()
    if not raw:
        return None
    q = raw.lower()

    has_switch_cue = bool(
        re.search(
            r"\b(switch|change|set|use|talk|speak|reply|answer|language|lang|bhasha|bhashe|mein|maathadi|matadi|heli|matladu|pesu|bolo|bolun|parayoo|bola)\b",
            q,
        )
        or any(
            w in raw
            for w in (
                "ಭಾಷೆ", "ಮಾತಾಡಿ", "ಹೇಳಿ", "ಬದಲಿಸಿ", "भाषा", "बोलो", "बदलें",
                "భాష", "మాట్లాడు", "மொழி", "பேசு", "ഭാഷ", "मराठीत", "বাংলায়",
            )
        )
    )
    # Bare 1-2 word language utterance (e.g., "Kannada", "English please", "தமிழ்")
    is_short_bare = len(q.split()) <= 2

    if not (has_switch_cue or is_short_bare):
        return None

    for code, aliases in LANGUAGE_ALIASES.items():
        for alias in aliases:
            if any("\u0900" <= c <= "\u0D7F" for c in alias):
                if alias in raw:
                    return code
            elif re.search(rf"\b{re.escape(alias)}\b", q):
                return code
    return None


def detect_language(text: str, current_lang: str = "kn-IN") -> str:
    """Detect language from Unicode script + code-mixed Romanized cues (defaults to current_lang)."""
    if not text or not text.strip():
        return current_lang if current_lang in SUPPORTED_LANGUAGES else "kn-IN"

    if re.search(r"[\u0C80-\u0CFF]", text):
        return "kn-IN"
    if re.search(r"[\u0C00-\u0C7F]", text):
        return "te-IN"
    if re.search(r"[\u0B80-\u0BFF]", text):
        return "ta-IN"
    if re.search(r"[\u0D00-\u0D7F]", text):
        return "ml-IN"
    if re.search(r"[\u0980-\u09FF]", text):
        return "bn-IN"
    if re.search(r"[\u0900-\u097F]", text):
        words = set(re.split(r"[\s,?.!।]+", text))
        if any(tok in words or (len(tok) >= 4 and tok in text) for tok in MARATHI_DEVANAGARI_HINTS) or current_lang == "mr-IN":
            return "mr-IN"
        return "hi-IN"

    q = text.lower()
    best_lang = None
    best_hits = 0
    for lang_code, hints in ROMANIZED_LANG_HINTS.items():
        hits = sum(1 for h in hints if re.search(rf"\b{re.escape(h)}\b", q))
        if hits > best_hits:
            best_hits = hits
            best_lang = lang_code

    if best_lang and best_hits > 0:
        return best_lang
    return current_lang if current_lang in SUPPORTED_LANGUAGES else "kn-IN"


TRYON_KEYWORDS = [
    "try", "try on", "try-on", "wear", "drape", "put on", "virtual", "preview",
    "how will this look", "show on me", "look on me",
    "ಟ್ರೈ", "ಹಾಕಿ ತೋರಿಸಿ", "ತೊಟ್ಟು", "ನೋಡಬೇಕು", "ನನ್ನ ಮೇಲೆ", "ಉಟ್ಟು",
    "ट्राई", "पहन", "पहनाकर", "दिखाओ", "लगेगी",
    "ట్రై", "వేసుకొని", "చూపించు", "ఎలా ఉంటుంది",
    "ட்ரை", "போட்டு", "கட்டி", "காட்டு",
    "ട്രൈ", "ഉടുത്തു", "കാണിക്കൂ",
    "ट्राय", "नेसायची", "दाखवा", "दिसेल",
    "ট্রাই", "পরে দেখান", "কেমন লাগবে",
]

STYLING_KEYWORDS = [
    "style", "styling", "match", "matching", "blouse", "jewellery", "jewelry",
    "occasion", "wedding", "festival", "festive", "party", "recommend", "suggest",
    "suit me", "which color", "advice", "outfit", "look good", "pallu", "draping",
    "accessories", "earrings", "bangles",
    "ಬ್ಲೌಸ್", "ಆಭರಣ", "ಮದುವೆ", "ಹಬ್ಬ", "ಚೆನ್ನಾಗಿ", "ಸಲಹೆ", "ಒಪ್ಪುತ್ತದೆಯೇ", "ಹೊಂದಿಕೊಳ್ಳುವ",
    "ब्लाउज", "ज्वेलरी", "शादी", "त्योहार", "सलाह", "सूट", "गहने",
    "బ్లౌజ్", "నగలు", "పెళ్ళి", "సలహా", "పండుగ",
    "ஜாக்கெட்", "நகை", "கல்யாணம்", "ஆலோசனை", "திருவிழா",
    "ബ്ലൗസ്", "ആഭരണം", "കല്യാണം", "ഉത്സവം",
    "ब्लाऊज", "दागिने", "लग्न", "सण",
    "ব্লাউজ", "গয়না", "বিয়ে", "উৎসব",
]

SCAN_KEYWORDS = [
    "what is this", "which saree", "identify", "scan", "tell me about this",
    "weave", "fabric", "cluster", "origin", "handloom", "gi tag", "where was it woven",
    "ಇದು ಯಾವುದು", "ಯಾವ ಸೀರೆ", "ಯಾವ ನೇಯ್ಗೆ", "ನೇಯ್ಗೆಯ", "ಸ್ಕ್ಯಾನ್", "ಮಾಹಿತಿ", "ಎಲ್ಲಿಂದ", "ವಿಶೇಷತೆ", "ಟ್ಯಾಗ್",
    "यह क्या है", "कौन सी साड़ी", "पहचानो", "कहाँ की है", "हैंडलूम", "क्लस्टर", "स्कैन",
    "ఇది ఏమిటి", "ఏ చీర", "ఎక్కడిది", "చేనేత", "ప్రాంతపు",
    "இது என்ன", "எந்த சேலை", "நெசவு",
    "ഇത് എന്താണ്", "ഏത് സാരി", "നെയ്ത്ത്",
    "ही कोणती", "काय आहे", "हातमाग", "क्लस्टरची",
    "এটা কী", "কোন শাড়ি", "তাঁত", "ক্লাস্টারের",
]

_INTENT_SERVER_DOWN_UNTIL = 0.0


def classify_intent(text: str, intent_hint: str | None = None, has_image: bool = False) -> dict:
    """
    Classify user utterance into one of the 4 retail mirror intents.
    Uses local MuRIL/IndicBERT microservice if INTENT_CLASSIFIER_URL responds
    (with 60s failure backoff so offline setups incur zero latency penalty),
    otherwise uses multilingual heuristic scoring.
    """
    global _INTENT_SERVER_DOWN_UNTIL
    valid_intents = {"VIRTUAL_TRYON", "STYLING_ADVISOR", "CATALOGUE_SCAN", "SALES_ASSISTANT"}
    if intent_hint and intent_hint.upper() in valid_intents:
        return {"intent": intent_hint.upper(), "confidence": 1.0, "source": "hint"}

    model_url = os.environ.get("INTENT_CLASSIFIER_URL", "").strip()
    if model_url and text.strip() and time.monotonic() > _INTENT_SERVER_DOWN_UNTIL:
        try:
            resp = requests.post(model_url, json={"text": text}, timeout=0.45)
            if resp.ok:
                data = resp.json()
                pred = (data.get("intent") or "").upper()
                if pred in valid_intents:
                    return {
                        "intent": pred,
                        "confidence": float(data.get("confidence", 0.9)),
                        "source": data.get("model", "muril-indicbert"),
                    }
        except Exception:
            _INTENT_SERVER_DOWN_UNTIL = time.monotonic() + 60.0

    q = (text or "").lower().strip()
    scores = {
        "VIRTUAL_TRYON": sum(2 for k in TRYON_KEYWORDS if k in q),
        "STYLING_ADVISOR": sum(2 for k in STYLING_KEYWORDS if k in q),
        "CATALOGUE_SCAN": sum(2 for k in SCAN_KEYWORDS if k in q),
        "SALES_ASSISTANT": 1,  # default retail query fallback (price, availability, shop info)
    }

    if has_image and scores["VIRTUAL_TRYON"] == 0 and scores["CATALOGUE_SCAN"] == 0:
        scores["STYLING_ADVISOR"] += 2

    best_intent = max(scores, key=scores.get)
    total = max(sum(scores.values()), 1)
    confidence = round(min(0.98, max(0.55, scores[best_intent] / total + 0.35)), 2)
    return {"intent": best_intent, "confidence": confidence, "source": "multilingual-rules"}
