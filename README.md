# JanSeva — From Voice to Verified Action

<p align="center">
  <strong>A Multilingual, Voice-Native Civic Welfare Recovery &amp; Rejection-Prevention Portal for Bharat</strong>
</p>

<p align="center">
  <a href="https://jan-seva-voice-civic-portal-qfxt.vercel.app">
    <img src="https://img.shields.io/badge/Live%20Demo-Vercel-0041CA?style=for-the-badge&logo=vercel" alt="Live Demo on Vercel" />
  </a>
  <a href="docs/janseva-demo.mp4">
    <img src="https://img.shields.io/badge/Watch%20Demo-2m%2050s%20Video-047857?style=for-the-badge&logo=youtube" alt="Watch Demo Video" />
  </a>
  <a href="https://github.com/Ashwinkumar-k10/JanSeva-voice-civic-portal/actions">
    <img src="https://img.shields.io/badge/CI%20%2F%20CT-Passing%20(E2E)-047857?style=for-the-badge&logo=githubactions" alt="CI/CT Passing" />
  </a>
  <img src="https://img.shields.io/badge/Architecture-Neuro--Symbolic-0041CA?style=for-the-badge" alt="Neuro-Symbolic Architecture" />
  <img src="https://img.shields.io/badge/Languages-EN%20%7C%20TA%20%7C%20Tanglish%20%7C%20TE%20%7C%20HI-047857?style=for-the-badge" alt="5 Languages" />
  <img src="https://img.shields.io/badge/Backend-FastAPI%20%2B%20SQLite%20WAL-111827?style=for-the-badge" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Frontend-React%20%2B%20TypeScript-0041CA?style=for-the-badge" alt="React TypeScript" />
  <img src="https://img.shields.io/badge/Tests-12%20Passed%20(pytest)-047857?style=for-the-badge" alt="Tests Passing" />
  <img src="https://img.shields.io/badge/API%20Keys-Zero--Key%20Local%20Mode-111827?style=for-the-badge" alt="Zero-Key Mode" />
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-047857?style=for-the-badge" alt="MIT License" />
  </a>
</p>

---

> **The Problem:** Millions of rural welfare applications are rejected over minor paperwork mismatches—like a 1-character Patta survey conflict or an ambiguous income unit—forcing citizens through 5–7 redundant office visits across schemes.

**JanSeva** helps smallholder farmers, rural women, daily-wage workers, students, and senior citizens turn welfare application rejections and fragmented paperwork into an **exact, minimum-step, evidence-backed recovery plan**—by speaking or chatting naturally in **English, Tamil (`தமிழ்`), Tanglish, Telugu (`తెలుగు`), or Hindi (`हिन्दी`)**.

> **Live Demo:** **[https://jan-seva-voice-civic-portal-qfxt.vercel.app](https://jan-seva-voice-civic-portal-qfxt.vercel.app)**
>
> **Zero-Key Guarantee:** JanSeva boots and runs its complete voice, NLU, notice-diagnostic, dependency-solver, and PDF export pipeline with **zero `.env` secrets and zero external API keys** (`"key not set — running local deterministic mode"`).

---

## System Architecture

![JanSeva System Architecture](docs/janseva-system-architecture.png)

JanSeva enforces a strict **Neuro-Symbolic separation** between probabilistic language understanding and deterministic rule verification across six layers:

| Layer | Modules / Components | Responsibility |
| :--- | :--- | :--- |
| **1. Citizen Interaction Layer** | Voice, Typed Chat, Quick Chips | Supports **5 languages** (`English`, `தமிழ்`, `Tanglish`, `తెలుగు`, `हिन्दी`), starter questions, and the interactive Official Scheme Directory. |
| **2. Frontend Web App** | `CitizenView.tsx`, `useVoiceEngine.ts`, `DependencyGraph.tsx`, `i18n.ts` | React + TypeScript + Tailwind CSS UI with zero-clutter pre-input gating (`hasCitizenInput`), dynamic non-repeating follow-ups, and 3 core views (*Speak*, *Diagnose*, *Action Plan*). |
| **3. Voice & Input Processing** | `voice_nlu.py`, `tts.py`, `main.py` | Web Speech API / Wispr Flow / optional on-prem `faster-whisper` (`POST /api/asr/transcribe`), `edge-tts` neural audio + dual LRU cache (`256` server / `64` client) + `SpeechSynthesis` fallback, spoken number normalization, monthly/annual **Ambiguity Guard**, conversational greetings/identity NLU, and direct intent routing. |
| **4. Neuro-Symbolic Reasoning Core** | `eligibility.py`, `solver.py`, `ocr_recovery.py` | **A. Eligibility Engine** (4 strict states across **6 schemes**: *Uzhavar Pathukappu*, *PM-KISAN*, *KMUT*, *PM-SYM*, *PMAY-G*, *NSAP*); **B. Welfare Dependency Graph** (AND/OR shared requirements); **C. Minimum-Step Solver** (exact branch-and-bound, 5→2 benchmark, cycle detection); **D. Document & Rejection Recovery** (PDF/TXT/PNG/JPG + built-in `tesseract-ocr` `eng+tam+hin`, Patta-Chitta mismatch detection, prompt-injection sanitization, VAO appeal draft). |
| **5. State, Confirmation & Export** | `store.py`, `export_pdf.py`, `contracts.py` | SQLite (WAL mode) with monotonic `state_version`, stale confirmation guards (`409 Conflict` / `403 Forbidden`), version-locked **PDF Action Slip** (ReportLab), `@media print` Action Sheet, and structured JSON packet. |
| **6. Operations, Validation & Deployment** | `main.py`, `Dockerfile`, `docker-compose.yml`, `.github/workflows` | FastAPI + Uvicorn + Pydantic v2, Zero-Key Local Mode, `ENABLE_REAL_GOVT_SUBMISSION=false` safety lock, **12 passed** backend tests (`pytest`), **Playwright UI E2E** + **CT live API E2E**, and live on Vercel. |

### Documentation & Artifacts
- **Technical Architecture:** [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)

---

## Key Capabilities

### 1. Multilingual Voice & Chatbot Experience
- **5-Language Instant Switching:** Switches 100% of UI copy, scheme names, office desks, dependency graph nodes, and neural voice playback across **English, தமிழ், Tanglish, తెలుగు, and हिन्दी**.
- **Clean Pre-Input Gating:** Step 2 (Diagnosis) and Step 3 (Action Plan) remain hidden until the citizen speaks, types, or clicks a scheme card (`Check This Scheme`), preventing premature `0%` mock progress bars.
- **ChatGPT-Style Scrollable Voice & Chat Box:** Both voice transcripts (submitted automatically on `isFinal`) and typed messages appear inside a scrollable conversation thread (`max-h-[320px]`) with inline non-repeating follow-up question cards (`getDynamicFollowUps`) and a **"Show Different Questions"** toggle.

### 2. Safety-First NLU & Ambiguity Guard
- **No Silent Guessing:** Ambiguous utterances (e.g., `"My income is 8000"`) trigger a mandatory monthly vs. annual clarification turn before evaluating scheme eligibility.
- **Direct Intent Routing:** Questions about alternative documents (`asks_alt_doc`) or fixing a Patta mismatch (`asks_how_patta`) are answered immediately without forcing an income prompt first.

### 3. Multi-Notice Diagnostic & Anti-Injection
- Inspects 3 built-in rejection notice scenarios (*Madurai Patta/Chitta Survey Mismatch*, *Salem Missing Income/Residence*, *Thanjavur Unmapped Departmental Hold*) as well as uploaded `.pdf`, `.txt`, and `.png`/`.jpg` files.
- Treats all uploaded notice text strictly as untrusted data (`sanitize_untrusted_text`), highlights exact conflicts (`Survey No. 42/3B vs. 42/3A`), generates a 1-click **Copy VAO Request Letter**, and honestly discloses `ERR_IMAGE_OCR_UNCONFIGURED` when host OCR is unavailable.

### 4. Exact Minimum-Step Solver & Verified Exports
- Merges overlapping paperwork across **6 State & Central schemes** (**CM's Uzhavar Pathukappu Thittam**, **PM-KISAN Samman Nidhi**, **Kalaignar Magalir Urimai Thogai (KMUT)**, **PM-SYM Worker Pension**, **PMAY-G Rural Housing**, and **NSAP Old Age Pension**) into the minimum distinct steps.
- Includes an interactive **Welfare Dependency Graph**, a **Checklist Progress Ring** *(document completeness only — final approval rests with government officers)*, **Download Printable Slip (PDF)**, **Print Action Sheet** (`@media print` native Indic script CSS), and **JSON Packet Export**.

---

## Quick Start

### Option 1 — Live Hosted App (Instant, No Setup)
Open **[https://jan-seva-voice-civic-portal-qfxt.vercel.app](https://jan-seva-voice-civic-portal-qfxt.vercel.app)** directly in your browser — no installation, `.env`, or API keys required.

**Try It in 60 Seconds (or watch the [2m 50s Voiced & Captioned Demo Video](docs/janseva-demo.mp4) | [Subtitles `.srt`](docs/janseva-demo.srt)):**
1. **Voice / Chat Intake:** Tap the microphone or type `"My agriculture subsidy was rejected because of a Patta mismatch, family income is 1 lakh"`, then confirm **Annual income** on the Ambiguity Guard turn.
2. **Notice Check:** Click **Load Sample Notice** (or upload `demo_notices/01_patta_survey_mismatch.pdf`) to pinpoint the exact `108/2B` vs `108/2A` conflict and copy the drafted VAO request letter.
3. **Action Plan & Slip:** Check off the deduplicated steps, explore the **Interactive Welfare Dependency Graph**, and click **Confirm Everything Is Correct → Download Printable Slip (PDF)**.

### Option 2 — Docker Compose (Recommended Local)
```bash
docker compose up --build
```
Open **[http://localhost:3000](http://localhost:3000)** — no `.env` or API keys required.

### Option 3 — Local Development
```bash
# 1. Build the frontend bundle
cd frontend
npm install
npm run build
cd ..

# 2. Install backend dependencies & start unified server on port 3000
cd backend
pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 3000
```

---

## Verified Benchmarks, Ablation Study & Inference Latency

![JanSeva Empirical System Evaluation & Benchmarks](results/janseva_empirical_benchmarks.png)

### 1. Ablation Study (Component Impact)

| Configuration / Variant | Paperwork Steps (`ABC` / `TN`) | Safety & UX Outcome |
| :--- | :---: | :--- |
| **Without Exact B&B Solver** *(Naive per-scheme checklist)* | 5 / 7 steps | Duplicate document submissions across schemes |
| **Without Ambiguity Guard** *(Silent unit assumption)* | — | Risks wrong eligibility on ambiguous `₹8,000` input |
| **Without Pre-Input Gating** *(Static initial dashboard)* | — | Shows premature `0%` progress & mock checklists |
| **Without Sanitized Notice Parser** *(Raw LLM prompt)* | — | Vulnerable to prompt-injection text inside uploads |
| **Full JanSeva System (Neuro-Symbolic)** | **2 / 3 steps (`-60%` / `-57%`)** | **`optimality_verified=True`, zero-guess clarification, clean UX** |

### 2. Measured Pipeline Inference Times (Zero-Key Local Mode)

All automated tests pass cleanly (`pytest -v backend/tests`, **12 passed**), and live API timings were measured directly against `http://127.0.0.1:3000` (full raw JSON in [`results/benchmark_results.json`](results/benchmark_results.json)):

| Pipeline Stage / Endpoint | Measured Latency | Result / Output |
| :--- | :---: | :--- |
| **Symbolic Solver (`benchmark_abc`)** | **`1.17 ms`** | 3 schemes, 5 requests → **2** distinct actions (`optimality_verified=True`) |
| **Symbolic Solver (`tamil_nadu`)** | **`5.16 ms`** | 3 schemes, 7 requests → **3** distinct actions (`optimality_verified=True`) |
| **Voice / Chat NLU + Solver (`/api/voice`, Mean)** | **`45.64 ms`** | Spoken number normalization, Ambiguity Guard & rule re-evaluation |
| **Voice / Chat NLU + Solver (`/api/voice`, p95)** | **`59.78 ms`** | Well below `< 500 ms` SLA target |
| **Notice Diagnostic (`/api/notice`, Mean)** | **`47.05 ms`** | Sanitized notice parsing, conflict pinpointing & VAO appeal draft |
| **Cached Neural TTS (`/api/tts`, Mean)** | **`14.98 ms`** | `audio/mpeg` regional voice playback (`en`, `ta`, `hi`, `te`) |
| **A4 Printable Slip Export (`/export/pdf`)** | **`41.28 ms`** | Valid `%PDF` citizen slip (`3,410 bytes`) behind `403`/`409` consent lock |

---

## Dashboard & Working Results (`results/`)

Explore the full set of live dashboard screenshots and benchmark outputs in **[`results/`](results/README.md)**:

| Clean Landing & Scheme Cards | Chatbot Ambiguity Guard & Follow-Ups |
| :---: | :---: |
| ![Clean Landing](results/01_clean_landing_and_schemes.png) | ![Chatbot Follow-ups](results/02_chatbot_ambiguity_and_followups.png) |

| Hindi (`हिन्दी`) Multilingual Mode | 100% Action Plan, PDF Slip & Dependency Graph |
| :---: | :---: |
| ![Hindi UI](results/03_hindi_multilingual_ui.png) | ![Action Plan and Graph](results/04_dependency_graph_and_100pct_slip.png) |

---

## Repository Structure

```text
├── .github/workflows/docker-verify.yml  # CI/CT: pytest + Docker Compose + Playwright UI E2E + Live API E2E
├── api/                                 # Vercel serverless FastAPI entrypoint
├── backend/
│   ├── app/
│   │   ├── main.py                      # FastAPI app & unified static + API routes
│   │   ├── voice_nlu.py                 # Multilingual NLU, Ambiguity Guard & intent routing
│   │   ├── eligibility.py               # 4-state deterministic rule evaluator
│   │   ├── solver.py                    # Exact AND/OR branch-and-bound solver
│   │   ├── ocr_recovery.py              # Sanitized notice parsing & VAO appeal drafting
│   │   ├── tts.py                       # Pre-warmed edge-tts + 256-entry LRU cache
│   │   ├── store.py                     # SQLite WAL session store + state_version lock
│   │   ├── export_pdf.py                # ReportLab A4 Printable Citizen Slip generator
│   │   └── contracts.py                 # Strict Pydantic v2 data contracts
│   ├── fixtures/                        # Versioned TN scheme rules & synthetic notices
│   ├── tests/                           # 12 automated verification tests
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/CitizenView.tsx   # Main civic portal & chatbot UX
│   │   ├── components/DependencyGraph.tsx
│   │   ├── hooks/useVoiceEngine.ts      # Web Speech API + Web Audio + TTS playback
│   │   └── utils/i18n.ts                # 5-language UI copy & dynamic follow-up bank
│   └── package.json
├── docs/
│   ├── janseva-demo.mp4                 # 2m 50s voiced & captioned end-to-end demo video
│   ├── janseva-demo.srt                 # Synced subtitle track (User, JanSeva, Narrator)
│   ├── janseva-system-architecture.png  # End-to-end system architecture diagram
│   └── ARCHITECTURE.md                  # Technical design & neuro-symbolic guardrails
├── results/
│   ├── janseva_empirical_benchmarks.png # 4-panel empirical evaluation, ablation & latency chart
│   ├── benchmark_results.json           # Raw measured API latencies & optimality JSON
│   ├── 01_clean_landing_and_schemes.png # Pre-input gated landing & scheme cards
│   ├── 02_chatbot_ambiguity_and_followups.png
│   ├── 03_hindi_multilingual_ui.png
│   ├── 04_dependency_graph_and_100pct_slip.png
│   └── README.md
├── Dockerfile & docker-compose.yml      # Single-command boot on port 3000
├── railway.json                         # Railway container deployment config
└── .env.example                         # Safe placeholder template (no secrets needed)
```

---

## Honest Scope & Guardrails
- **Voice Input:** Live microphone transcription uses browser Web Speech API, Wispr Flow dictation, or the optional on-premises `POST /api/asr/transcribe` (`faster-whisper`) endpoint; typed chat fallback is always available.
- **Image OCR:** Selectable PDFs, `.txt`, and PNG/JPEG metadata work out of the box; `Dockerfile` bakes in `tesseract-ocr` (`eng+tam+hin`) for offline container OCR, while serverless environments without Tesseract disclose `ERR_IMAGE_OCR_UNCONFIGURED`.
- **No Fabricated Submissions:** Automated submission to live government portals is disabled by design (`ENABLE_REAL_GOVT_SUBMISSION=false`). Exported PDFs/JSON packets carry explicit verification disclosures.
