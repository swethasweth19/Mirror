# VOX AI — Kannada-First Multilingual AI Smart Mirror for Handloom & Silk MSMEs

> **KSCST 50th Series Student Project Programme (2026–2027)**  
> *VOX AI: A Kannada-First Multilingual AI Smart Mirror for Virtual Saree and Garment Try-On to Strengthen Karnataka's Handloom and Silk Retail MSMEs*  
> Department of CSE (AI & ML), Nagarjuna College of Engineering and Technology (NCET), Bengaluru

---

## Three-Layer System Architecture

1. **Layer 1 — Smart Mirror Edge UI (`frontend/`)**
   - **Kannada-first (`kn-IN`)** voice & touch HUD across **8 Indian languages**: Kannada, Telugu, Hindi, Tamil, Malayalam, Marathi, Bengali, and English.
   - **MediaPipe** shopper pose/presence detection + **explicit consent prompt** before camera capture + **in-memory-only processing** (instant erasure on session end).
   - Shop-floor **Whisper ASR clip** fallback (`/api/asr`) alongside Web Speech API and neural TTS (`/api/tts`).

2. **Layer 2 — Python Flask Backend, SQLite & Retailer Portal (`app.py`, `backend/`)**
   - **SQLite Catalogue (`backend/db.py`)**: pre-seeded with GI-tagged Karnataka handloom weaves (Mysore Silk, Ilkal, Molakalmuru, Udupi Cotton, Doddaballapura, Guledgudda Khana).
   - **Drape-Aware Virtual Try-On (`backend/vton.py`)**: saree-specific prompt templates (pleats, pallu, zari border) with Gemini / Hugging Face FLUX support + zero-cost local drape compositor fallback.
   - **Retailer Web Portal (`/portal`)**: catalogue upload/management and strictly anonymous design-interest & language analytics dashboard + CSV export.

3. **Layer 3 — n8n AI Orchestration Pipeline (`workflow_voxai_handloom_n8n.json`)**
   - Uses a dedicated workflow name (`VOX AI - Kannada Handloom Smart Mirror Pipeline`) and webhook (`/webhook/vox-handloom-agent`) separate from any prior mirror workflows.
   - Routes queries across 4 branches: **Virtual Try-On**, **Styling Advisor**, **Catalogue Scan ("What is this?")**, and **Sales Assistant**.

---

## Quick Start (Local Development)

### 1. Install Dependencies & Configure Environment
```powershell
pip install -r requirements.txt
copy .env.example .env
# Edit .env and add your GROQ_API_KEY (and optional GEMINI_API_KEY / HF_TOKEN)
```

### 2. Start the Flask Server
```powershell
python app.py
```
- **Smart Mirror UI:** `http://localhost:5000/`
- **Retailer Portal:** `http://localhost:5000/portal`

### 3. Connect Your New n8n Workflow (Separate from Old Workflows)
1. Open n8n at `http://localhost:5678`.
2. Import [`workflow_voxai_handloom_n8n.json`](workflow_voxai_handloom_n8n.json) into your new workflow (uses `/webhook/vox-handloom-agent`).
3. Replace `YOUR_GROQ_API_KEY` in the Groq nodes and click **Publish / Active**.

### 4. Train & Evaluate Intent Classifier (Objectives O2–O3)
```powershell
pip install -r requirements-ml.txt
python ml/evaluate_benchmarks.py --csv data/intent_dataset_sample.csv
python ml/train_intent_classifier.py --csv data/intent_dataset_sample.csv --model google/muril-base-cased
```

---

## Deploying to a New Vercel Project (Optional Cloud Demo)
This repository includes [`vercel.json`](vercel.json) and [`api/index.py`](api/index.py) configured for a fresh Vercel deployment linked to `swethasweth19/Mirror` (SQLite automatically uses `/tmp/voxai.db` seeded from `data/seed_catalogue.json`). Add `GROQ_API_KEY` (and optional `GEMINI_API_KEY` / `HF_TOKEN`) in your new Vercel project's Environment Variables.
