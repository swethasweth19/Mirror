"""
Multilingual & Code-Mixed Customer Sentiment Analyzer for VOX AI.

Detects customer sentiment across English and Indian languages (Kannada, Hindi,
Telugu, Tamil, Malayalam, Marathi, Bengali + code-mixed phrases) so Jarvis/Lisa
can adapt response tone empathetically and log strictly anonymous sentiment metrics.
"""

import re

POSITIVE_TERMS = {
    "love", "like", "nice", "good", "great", "awesome", "beautiful", "pretty",
    "gorgeous", "stunning", "amazing", "perfect", "super", "best", "wow", "happy",
    "fantastic", "lovely", "excellent", "suits", "chennagide", "tumba", "chala",
    "bagundi", "superb", "mast", "bahut achha", "sundar", "shandar", "arputham",
    "nalla", "chan", "bhalo", "ಚೆನ್ನಾಗಿದೆ", "ತುಂಬಾ", "ಸೂಪರ್", "ಸುಂದರ", "ಅದ್ಭುತ",
    "బాగుంది", "అద్భుతం", "अच्छा", "सुंदर", "बढ़िया", "அழகு", "நல்லா", "മനോഹരം",
    "छान", "सुंदर", "ভালো", "সুন্দর",
}

HESITANT_OR_NEGATIVE_TERMS = {
    "bad", "ugly", "worst", "hate", "dislike", "boring", "dull", "expensive",
    "costly", "too much", "confused", "unsure", "not good", "don't like",
    "doesn't suit", "not nice", "heavy", "uncomfortable", "problem", "issue",
    "chennagilla", "ishta illa", "beda", "jasthi", "bale", "mahanga", "kharab",
    "bekar", "ಬೇಡ", "ಚೆನ್ನಾಗಿಲ್ಲ", "ಇಷ್ಟ ಇಲ್ಲ", "ಜಾಸ್ತಿ", "महंगा", "अच्छा नहीं",
    "बागాలేదు", "நல்லா இல்லை", "മോശം", "महाग", "খারাপ",
}

CURIOUS_TERMS = {
    "how", "why", "what", "where", "which", "when", "who", "tell me", "explain",
    "made", "famous", "weaver", "weavers", "silk", "cluster", "history", "story",
    "ಹೇಗೆ", "ಏನು", "ಎಲ್ಲಿ", "ಯಾವುದು", "ತಿಳಿಸಿ", "ನೇಯ್ಗೆ", "ರೇಷ್ಮೆ",
    "कैसे", "क्या", "कहाँ", "बताओ", "बुनकर", "रेशम",
    "ఎలా", "ఏమిటి", "ఎక్కడ", "చెప్పండి",
    "எப்படி", "என்ன", "எங்கே",
}


def analyze_sentiment(text: str) -> dict:
    """
    Classify text into sentiment polarity + retail emotion label.
    Returns `{ label, polarity, score, badge, tone_instruction }`.
    """
    raw = (text or "").strip()
    lower = raw.lower()
    if not raw:
        return {
            "label": "NEUTRAL",
            "polarity": "neutral",
            "score": 0.5,
            "badge": "😐 Neutral",
            "tone_instruction": "Respond politely and clearly.",
        }

    pos_hits = sum(1 for t in POSITIVE_TERMS if t in lower)
    neg_hits = sum(1 for t in HESITANT_OR_NEGATIVE_TERMS if t in lower)
    cur_hits = sum(1 for t in CURIOUS_TERMS if t in lower)

    # Handle explicit negation flipping positive words ("not good", "not nice")
    if re.search(r"\b(not|no|never|illa|nahi|ledu)\s+(good|nice|great|super|like|suit)\b", lower):
        neg_hits += 2
        pos_hits = max(0, pos_hits - 1)

    if neg_hits > pos_hits:
        return {
            "label": "HESITANT_OR_NEGATIVE",
            "polarity": "negative",
            "score": round(max(0.1, 0.35 - 0.08 * neg_hits), 2),
            "badge": "😟 Needs Help",
            "tone_instruction": "Customer seems unsure or dissatisfied. Be extra reassuring, polite, and offer helpful alternatives or clearer options.",
        }
    if pos_hits > 0:
        return {
            "label": "POSITIVE",
            "polarity": "positive",
            "score": round(min(0.98, 0.72 + 0.08 * pos_hits), 2),
            "badge": "😊 Positive",
            "tone_instruction": "Customer sounds happy and engaged. Match their enthusiasm warmly!",
        }
    if cur_hits > 0:
        return {
            "label": "CURIOUS",
            "polarity": "neutral",
            "score": 0.62,
            "badge": "🤔 Curious",
            "tone_instruction": "Customer is asking an informational question. Give a clear, informative, accurate answer.",
        }

    return {
        "label": "NEUTRAL",
        "polarity": "neutral",
        "score": 0.5,
        "badge": "😐 Neutral",
        "tone_instruction": "Respond warmly, helpfully, and concisely.",
    }
