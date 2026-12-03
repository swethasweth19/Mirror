"""
Fine-tune MuRIL / IndicBERT for Multilingual Retail Intent Classification (Objective O3).

Target classes (aligned with Layer 3 n8n Switch Router):
  0: VIRTUAL_TRYON
  1: STYLING_ADVISOR
  2: CATALOGUE_SCAN
  3: SALES_ASSISTANT

Usage:
  python ml/train_intent_classifier.py --csv data/intent_dataset_sample.csv --model google/muril-base-cased --epochs 5
"""

import argparse
import csv
import json
import os
from collections import Counter

import numpy as np
import torch
from sklearn.metrics import classification_report, f1_score, precision_score, recall_score
from sklearn.model_selection import train_test_split
from torch.utils.data import Dataset
from transformers import (
    AutoModelForSequenceClassification,
    AutoTokenizer,
    Trainer,
    TrainingArguments,
)

INTENT_LABELS = [
    "VIRTUAL_TRYON",
    "STYLING_ADVISOR",
    "CATALOGUE_SCAN",
    "SALES_ASSISTANT",
]
LABEL2ID = {label: i for i, label in enumerate(INTENT_LABELS)}
ID2LABEL = {i: label for i, label in enumerate(INTENT_LABELS)}


class RetailIntentDataset(Dataset):
    def __init__(self, texts: list[str], labels: list[int], tokenizer, max_len: int = 96):
        self.encodings = tokenizer(
            texts,
            truncation=True,
            padding=True,
            max_length=max_len,
        )
        self.labels = labels

    def __len__(self):
        return len(self.labels)

    def __getitem__(self, idx):
        item = {k: torch.tensor(v[idx]) for k, v in self.encodings.items()}
        item["labels"] = torch.tensor(self.labels[idx], dtype=torch.long)
        return item


def load_csv(csv_path: str) -> tuple[list[str], list[int]]:
    texts, labels = [], []
    with open(csv_path, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            text = (row.get("text") or "").strip()
            intent = (row.get("intent") or "").strip().upper()
            if text and intent in LABEL2ID:
                texts.append(text)
                labels.append(LABEL2ID[intent])
    return texts, labels


def compute_metrics(eval_pred):
    logits, labels = eval_pred
    preds = np.argmax(logits, axis=-1)
    return {
        "precision_macro": precision_score(labels, preds, average="macro", zero_division=0),
        "recall_macro": recall_score(labels, preds, average="macro", zero_division=0),
        "macro_f1": f1_score(labels, preds, average="macro", zero_division=0),
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--csv", default="data/intent_dataset_sample.csv")
    parser.add_argument("--model", default="google/muril-base-cased")
    parser.add_argument("--out_dir", default="ml/checkpoints/vox_intent_muril")
    parser.add_argument("--epochs", type=int, default=4)
    parser.add_argument("--batch_size", type=int, default=8)
    args = parser.parse_args()

    texts, labels = load_csv(args.csv)
    print(f"Loaded {len(texts)} samples. Class counts: {Counter(labels)}")

    stratify = labels if len(texts) >= 20 and min(Counter(labels).values()) >= 2 else None
    x_train, x_val, y_train, y_val = train_test_split(
        texts, labels, test_size=0.25, random_state=42, stratify=stratify
    )

    tokenizer = AutoTokenizer.from_pretrained(args.model)
    model = AutoModelForSequenceClassification.from_pretrained(
        args.model,
        num_labels=len(INTENT_LABELS),
        id2label=ID2LABEL,
        label2id=LABEL2ID,
    )

    train_ds = RetailIntentDataset(x_train, y_train, tokenizer)
    val_ds = RetailIntentDataset(x_val, y_val, tokenizer)

    os.makedirs(args.out_dir, exist_ok=True)
    training_args = TrainingArguments(
        output_dir=args.out_dir,
        num_train_epochs=args.epochs,
        per_device_train_batch_size=args.batch_size,
        per_device_eval_batch_size=args.batch_size,
        learning_rate=3e-5,
        weight_decay=0.01,
        eval_strategy="epoch",
        save_strategy="epoch",
        load_best_model_at_end=True,
        metric_for_best_model="macro_f1",
        logging_steps=5,
        report_to="none",
    )

    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=train_ds,
        eval_dataset=val_ds,
        compute_metrics=compute_metrics,
    )
    trainer.train()

    preds_out = trainer.predict(val_ds)
    y_pred = np.argmax(preds_out.predictions, axis=-1)
    report = classification_report(
        y_val,
        y_pred,
        labels=list(range(len(INTENT_LABELS))),
        target_names=INTENT_LABELS,
        zero_division=0,
    )
    print("\nValidation Classification Report:\n", report)

    trainer.save_model(args.out_dir)
    tokenizer.save_pretrained(args.out_dir)
    with open(os.path.join(args.out_dir, "metrics.json"), "w", encoding="utf-8") as f:
        json.dump(preds_out.metrics, f, indent=2)
    print(f"Saved fine-tuned intent classifier to {args.out_dir}")


if __name__ == "__main__":
    main()
