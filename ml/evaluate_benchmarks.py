"""
KSCST Proposal Evaluation Harness (Page 6 Metrics):
  1. Language Identification accuracy across 8 languages & code-mixed queries
  2. Retail Intent Classification Precision / Recall / Macro-F1
  3. Optional End-to-End Orchestration & VTON Latency over N trials
"""

import argparse
import csv
import os
import sys
import time
import requests

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

from backend.languages import classify_intent, detect_language  # noqa: E402


def evaluate_csv(csv_path: str) -> None:
    rows = []
    with open(csv_path, "r", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))

    lang_correct = 0
    intent_correct = 0
    intents = ["VIRTUAL_TRYON", "STYLING_ADVISOR", "CATALOGUE_SCAN", "SALES_ASSISTANT"]
    tp = {k: 0 for k in intents}
    fp = {k: 0 for k in intents}
    fn = {k: 0 for k in intents}

    for r in rows:
        text = r["text"]
        gold_lang = r["language"]
        gold_intent = r["intent"]

        pred_lang = detect_language(text, current_lang="en-IN")
        if pred_lang == gold_lang:
            lang_correct += 1

        pred_intent = classify_intent(text)["intent"]
        if pred_intent == gold_intent:
            intent_correct += 1
            tp[gold_intent] += 1
        else:
            fp[pred_intent] += 1
            fn[gold_intent] += 1

    n = max(len(rows), 1)
    f1s = []
    print(f"=== Offline Evaluation ({n} utterances) ===")
    print(f"Language ID Accuracy: {lang_correct}/{n} ({lang_correct / n * 100:.1f}%)")
    print(f"Intent Accuracy:      {intent_correct}/{n} ({intent_correct / n * 100:.1f}%)")
    for k in intents:
        prec = tp[k] / max(tp[k] + fp[k], 1)
        rec = tp[k] / max(tp[k] + fn[k], 1)
        f1 = (2 * prec * rec / (prec + rec)) if (prec + rec) else 0.0
        f1s.append(f1)
        print(f"  {k:16s} -> P={prec:.2f}, R={rec:.2f}, F1={f1:.2f}")
    print(f"Macro-F1: {sum(f1s) / len(f1s):.3f}")


def benchmark_server(base_url: str, trials: int) -> None:
    latencies = []
    for i in range(trials):
        t0 = time.perf_counter()
        resp = requests.post(
            f"{base_url.rstrip('/')}/api/orchestrate",
            json={
                "query": "ಈ ಮೈಸೂರು ರೇಷ್ಮೆ ಸೀರೆ ಬೆಲೆ ಎಷ್ಟು?",
                "language": "kn-IN",
                "catalogue_id": "SAREE-MYS-001",
            },
            timeout=20,
        )
        resp.raise_for_status()
        latencies.append((time.perf_counter() - t0) * 1000)

    avg_ms = sum(latencies) / max(len(latencies), 1)
    print(f"=== Server Latency ({trials} trials) ===")
    print(f"Mean: {avg_ms:.1f} ms | Min: {min(latencies):.1f} ms | Max: {max(latencies):.1f} ms")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--csv", default="data/intent_dataset_sample.csv")
    parser.add_argument("--server", default="")
    parser.add_argument("--trials", type=int, default=10)
    args = parser.parse_args()

    evaluate_csv(args.csv)
    if args.server:
        benchmark_server(args.server, args.trials)
