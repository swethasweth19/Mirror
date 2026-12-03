"""
Local Microservice for Fine-Tuned MuRIL/IndicBERT Intent Classifier (Port 5055).
Set `INTENT_CLASSIFIER_URL=http://localhost:5055/predict` in `.env` so Flask & n8n
route retail queries using the trained transformer model.
"""

import os
import torch
from flask import Flask, jsonify, request
from transformers import AutoModelForSequenceClassification, AutoTokenizer

MODEL_DIR = os.environ.get("VOX_INTENT_MODEL_DIR", "ml/checkpoints/vox_intent_muril")

app = Flask(__name__)
tokenizer = None
model = None

if os.path.isdir(MODEL_DIR):
    tokenizer = AutoTokenizer.from_pretrained(MODEL_DIR)
    model = AutoModelForSequenceClassification.from_pretrained(MODEL_DIR)
    model.eval()


@app.route("/predict", methods=["POST"])
def predict():
    body = request.get_json(silent=True) or {}
    text = (body.get("text") or "").strip()
    if not text:
        return jsonify({"error": "text is required"}), 400
    if model is None or tokenizer is None:
        return jsonify({"error": f"Model not found at {MODEL_DIR}. Train first."}), 503

    inputs = tokenizer(text, return_tensors="pt", truncation=True, max_length=96)
    with torch.no_grad():
        logits = model(**inputs).logits
        probs = torch.softmax(logits, dim=-1)[0]
        idx = int(torch.argmax(probs).item())
        conf = float(probs[idx].item())

    intent = model.config.id2label[idx]
    return jsonify({"intent": intent, "confidence": round(conf, 4), "model": MODEL_DIR})


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("INTENT_PORT", 5055)))
