# JanSeva — From Voice to Verified Action

**A Voice-Native Welfare Recovery & Rejection-Prevention Portal for Bharat**

JanSeva helps smallholder farmers, rural women, daily-wage workers, students, and senior citizens in Tamil Nadu turn welfare application rejections and fragmented paperwork into a **minimum-step, evidence-backed recovery plan**—by speaking naturally in **Tamil (`தமிழ்`), Tanglish, Telugu (`తెలుగు`), Hindi (`हिन्दी`), or English**.

> **Zero-Key Guarantee:** JanSeva boots and executes its entire voice, NLU, diagnostic, and dependency-optimization workflow **with zero `.env` files and zero API keys**. When optional LLM/ASR keys are absent, it runs cleanly in `"key not set — running local deterministic mode"`.

---

## Quick Start (One Command via Docker Compose)

```bash
docker compose up --build
```
Open **[http://localhost:3000](http://localhost:3000)** — JanSeva loads immediately with no secret keys required.

*(Optional local setup without Docker:)*
```bash
# 1. Build frontend
cd frontend && npm install && npm run build && cd ..

# 2. Run unified backend + UI server on port 3000
cd backend && pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 3000
```

---

## Core Capabilities

1. **Civic Portal UI & 5-Language Pre-Warmed Neural Audio:**
   - Full 2-tier website navigation header (custom SVG civic emblem, helpline utility strip, section anchors, mobile menu drawer), **Official Schemes Directory**, and 3-column localized **Helpdesk & Contact Footer**.
   - Switches **100% of page copy, scheme names, office desks, dependency graph nodes, and neural voice audio** across **English, Tamil (`தமிழ்`), Tanglish, Telugu (`తెలుగు`), and Hindi (`हिन्दी`)** via `edge-tts` (`ta-IN-PallaviNeural`, `te-IN-ShrutiNeural`, `hi-IN-SwaraNeural`, `en-IN-NeerjaNeural`) backed by startup pre-warming, a 256-entry server LRU cache (`~2.4–4.3 ms` pre-warmed greetings), a 64-entry client blob cache (`0 ms` replays), `AbortController` overlap cancellation, and offline browser `SpeechSynthesis` fallback.
   - Supports browser Web Speech API + Web Audio visualizer + WebRTC noise suppression, **Wispr Flow** dictation box, spoken multilingual number & acreage recognition (*"one lakh"*, *"ஒரு லட்சம்"*, *"எட்டாயிரம்"*, *"ரெண்டு ஏக்கர்"*), and multi-turn spoken monthly/yearly clarification.

2. **Multi-Notice Diagnostic, Anti-Injection & 4-State Rules:**
   - Supports all 3 seeded notice scenarios (*Madurai Patta/Chitta Mismatch*, *Salem Missing Income/Residence*, *Thanjavur Unmapped Departmental Hold*) plus `.pdf`, `.txt`, and `.png`/`.jpg` uploads (reading embedded PNG/JPEG text metadata or local `tesseract` when installed, and honestly returning `ERR_IMAGE_OCR_UNCONFIGURED` rather than guessing when offline OCR isn't present).
   - Strips prompt-injection directives (`data ≠ instructions`), generates a 1-click **Copy VAO Request Letter** draft, and evaluates Tamil Nadu & Central rules (`CM's Uzhavar Pathukappu Thittam`, `PM-KISAN`, `Kalaignar Magalir Urimai Thogai`) into four deterministic states: **Verified (`SATISFIED`)**, **Missing**, **Uncertain**, and **Unmet (`UNSATISFIED`)**.

3. **Consolidated Action Checklist, Dependency Map & Printable Citizen Slip:**
   - Exact bounded branch-and-bound solver (cross-checked via exhaustive enumeration) minimizes distinct document acquisitions across schemes while detecting prerequisite cycles, infeasibilities, and alternative paths.
   - Features an interactive collapsible **Welfare Dependency Graph**, **Checklist Progress Ring** *(document completeness only — official approval rests with government officers)*, version-bound confirmation, **Download Printable Slip (PDF)** via ReportLab (`/api/sessions/{session_id}/export/pdf`), **Print Action Sheet** (`@media print` native Indic script CSS), and verified JSON export (`/api/sessions/{session_id}/export`).

---

## Measured Verification & Benchmark Results

All automated tests pass cleanly (`pytest -v backend/tests`, **`12 passed in 9.98s`**):

| Benchmark / Check | Measured Result |
| :--- | :--- |
| **Mandatory 5-to-2 Benchmark (`benchmark_abc`)** | **3 schemes**, **5** independent requests → **2** distinct actions (`income_certificate`, `residence_proof`), `optimality_verified=True` |
| **Tamil Nadu Live Recovery (`tamil_nadu`)** | **3 schemes**, **7** missing requests → **3** distinct actions, `optimality_verified=True` |
| **Pre-Warmed Greeting TTS (`ta / te / hi / en`)** | HTTP `200` `audio/mpeg` in **`2.38 – 4.29 ms`** |
| **Printable Slip PDF & JSON Export Guard** | Enforces `409`/`403` stale-consent locks; outputs valid A4 `%PDF` (`3,422 bytes`) + JSON packet |
| **End-to-End Local API p95 Latency** | `< 20 ms` local reasoning (`< 500 ms` target) |

* **Honest Scope:** Browser live mic transcription depends on Web Speech API or optional external Wispr Flow dictation; image-only scans require `tesseract` installed on host (`Dockerfile` / local OS); real government portal submission is disabled by design (`ENABLE_REAL_GOVT_SUBMISSION=false`).

---

## Project Layout

```text
├── .github/workflows/docker-verify.yml  # Automated pytest + Docker Compose boot CI check
├── backend/
│   ├── app/                             # FastAPI, Pydantic contracts, solver, NLU, TTS cache, PDF slip export, SQLite WAL store
│   ├── fixtures/                        # Versioned Tamil Nadu rules & 3 synthetic rejection notices
│   ├── tests/                           # Unit, security, 5-to-2 optimality, spoken NLU, PDF export, TTS cache & E2E tests
│   └── requirements.txt                 # Pinned Python dependencies
├── frontend/                            # React + TypeScript + Tailwind civic portal UI with 2-tier nav, logo, print CSS & footer
├── docs/
│   ├── ARCHITECTURE.md                  # Technical design & neuro-symbolic guardrails
│   ├── DEMO_SCRIPT.md                   # Shot-by-shot <= 3 min YouTube demo guide
│   └── JanSeva_Pitch_Deck.pdf           # Selectable-text 8-page pitch deck PDF
├── Dockerfile & docker-compose.yml      # Single-command boot on port 3000
├── railway.json                         # One-click Docker deployment config for Railway
└── .env.example                         # Safe placeholder env template
```
