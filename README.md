# VOX AI — Kannada-First Multilingual AI Smart Mirror for Handloom & Silk MSMEs

> **KSCST 50th Series Student Project Programme (2026–2027)**  
> *VOX AI: A Kannada-First Multilingual AI Smart Mirror for Virtual Saree and Garment Try-On to Strengthen Karnataka's Handloom and Silk Retail MSMEs*  
> Department of CSE (AI & ML), Nagarjuna College of Engineering and Technology (NCET), Bengaluru

---

## Three-Layer System Architecture

1. **Layer 1 — Smart Mirror Edge UI (`frontend/`)**
   - **Kannada-first (`kn-IN`)** voice & touch HUD across **8 Indian languages**: Kannada, Telugu, Hindi, Tamil, Malayalam, Marathi, Bengali, and English.
   - **MediaPipe Pose & Multi-Class Segmentation** (`@mediapipe/tasks-vision`) for live person detection, framing guidance, anatomical alignment, and face/hair/arm protection.
   - **Interactive Shop Catalogue Strip** with category/occasion filters (`All`, `Sarees`, `Silk`, `Cotton`, `Wedding`), instant switching without restart, **Before/After split comparison slider**, and **consented local download** (`Save Look`).
   - **Explicit Privacy Consent + In-Memory-Only Processing**: customer frames stay strictly in RAM and vanish immediately when **Erase** is clicked or spoken.
   - **Multilingual Voice Engine**: Web Speech API wake-word + auto-detecting Groq Whisper ASR clip fallback (`/api/asr`) + chunked neural TTS (`/api/tts`).

2. **Layer 2 — Python Flask Backend, SQLite & Retailer Portal (`app.py`, `backend/`)**
   - **SQLite Catalogue (`backend/db.py`)**: pre-seeded with 6 GI-tagged Karnataka handloom weaves (`frontend/assets/sarees/*.png`), fabric, occasion, stock availability, and weaver stories.
   - **Pose-Warped Virtual Saree Try-On (`backend/vton.py`)**:
     - Built-in local CV engine (`cv_saree_drape`): GrabCut garment segmentation + mannequin cleanup, 15-point piecewise-affine mesh warping (and 3-zone Nivi saree drape for flat fabric swatches), virtual-hem scaling for half/full-body framing, Lab illumination transfer, forearm/hand occlusion, and strict face/head/background preservation.
     - Optional cloud diffusion tiers (`replicate`, `fal`, `gemini`, `hf_space` with saree-shaped inpaint mask) when API keys (`REPLICATE_API_TOKEN`, `FAL_KEY`, `GEMINI_API_KEY`, `HF_TOKEN`) are configured in `.env`.
   - **Grounded Multilingual Retail AI (`backend/ai_providers.py`)**: Catalogue Scan (visual VLM + RGB swatch matcher), Styling Advisor (occasion/color/blouse/accessories), and Sales Assistant grounded strictly in live SQLite inventory + `KARNATAKA_WEAVER_AND_SILK_KB`.
   - **Retailer Web Portal (`/portal`)**: Add, edit (`PUT`), search, filter, and remove products with image uploads, stock control, and strictly anonymous design-interest, language, intent & sentiment analytics + CSV export.

3. **Layer 3 — n8n AI Orchestration Pipeline (`workflow_voxai_handloom_n8n.json`)**
   - Uses `/webhook/vox-handloom-agent` to route across 4 branches (**Virtual Try-On**, **Styling Advisor**, **Catalogue Scan**, **Sales Assistant**) with seamless in-process Flask fallback when n8n is offline.

---

## Hardware & Dependency Requirements

- **Local Development / Mirror Unit:** Python 3.11+, 8 GB+ RAM, webcam, microphone, speakers. For local generative diffusion (`CatVTON` / `IDM-VTON`), 12–24 GB NVIDIA VRAM is recommended (a 6 GB GPU like RTX 3050 runs the built-in `cv_saree_drape` engine in ~0.5s locally; optional cloud VTON keys unlock diffusion rendering).
- **Optional Environment Variables (`.env`):**
  - `GROQ_API_KEY` — Enables multilingual LLM/VLM (`qwen/qwen3.8-27b`) and Whisper ASR (`whisper-large-v3-turbo`).
  - `GEMINI_API_KEY`, `REPLICATE_API_TOKEN`, `FAL_KEY`, `HF_TOKEN` — Optional cloud Virtual Try-On diffusion backends.

---

## Quick Start (Local Development)

### 1. Install Dependencies & Configure Environment
```powershell
pip install -r requirements-ml.txt
copy .env.example .env
# Edit .env and add your GROQ_API_KEY (and optional GEMINI_API_KEY / REPLICATE_API_TOKEN / FAL_KEY / HF_TOKEN)
```

### 2. Start the Flask Server
```powershell
python app.py
```
- **Smart Mirror UI:** `http://localhost:5000/`
- **Retailer Portal:** `http://localhost:5000/portal`
- **VTON Capability Status:** `http://localhost:5000/api/vton/status`

### 3. Optional Layer 3 n8n Workflow
1. Start n8n (`n8n start`) and open `http://localhost:5678`.
2. Import [`workflow_voxai_handloom_n8n.json`](workflow_voxai_handloom_n8n.json) and activate it.
3. Configure `GROQ_API_KEY` in n8n environment variables (or update the Groq HTTP headers) and publish.

### 4. Run Tests & Evaluation Benchmarks
```powershell
python -m unittest tests/test_voxai.py -v
python ml/evaluate_benchmarks.py --csv data/intent_dataset_sample.csv
```
