# JanSeva — From Voice to Verified Action

<p align="center">
  <strong>A Multilingual, Voice-Native Civic Welfare Recovery &amp; Rejection-Prevention Portal for Bharat</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Architecture-Neuro--Symbolic-0041CA?style=for-the-badge" alt="Neuro-Symbolic Architecture" />
  <img src="https://img.shields.io/badge/Languages-EN%20%7C%20TA%20%7C%20Tanglish%20%7C%20TE%20%7C%20HI-047857?style=for-the-badge" alt="5 Languages" />
  <img src="https://img.shields.io/badge/Backend-FastAPI%20%2B%20SQLite%20WAL-111827?style=for-the-badge" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Frontend-React%20%2B%20TypeScript-0041CA?style=for-the-badge" alt="React TypeScript" />
  <img src="https://img.shields.io/badge/Tests-12%20Passed%20(pytest)-047857?style=for-the-badge" alt="Tests Passing" />
  <img src="https://img.shields.io/badge/API%20Keys-Zero--Key%20Local%20Mode-111827?style=for-the-badge" alt="Zero-Key Mode" />
</p>

---

**JanSeva** helps smallholder farmers, rural women, daily-wage workers, students, and senior citizens turn welfare application rejections and fragmented paperwork into an **exact, minimum-step, evidence-backed recovery plan**—by speaking or chatting naturally in **English, Tamil (`தமிழ்`), Tanglish, Telugu (`తెలుగు`), or Hindi (`हिन्दी`)**.

> **Zero-Key Guarantee:** JanSeva boots and runs its complete voice, NLU, notice-diagnostic, dependency-solver, and PDF export pipeline with **zero `.env` secrets and zero external API keys** (`"key not set — running local deterministic mode"`).

---

## System Architecture

![JanSeva End-to-End System Architecture](docs/janseva-architecture.png)

JanSeva enforces a strict **Neuro-Symbolic separation** between probabilistic language understanding and deterministic rule verification across six layers:

| Layer | Modules / Components | Responsibility |
| :--- | :--- | :--- |
| **1. Citizen Interaction Layer** | Voice, Typed Chat, Quick Chips | Supports **5 languages** (`English`, `தமிழ்`, `Tanglish`, `తెలుగు`, `हिन्दी`), starter questions, and the interactive Official Scheme Directory. |
| **2. Frontend Web App** | `CitizenView.tsx`, `useVoiceEngine.ts`, `DependencyGraph.tsx`, `i18n.ts` | React + TypeScript + Tailwind CSS UI with zero-clutter pre-input gating (`hasCitizenInput`), dynamic non-repeating follow-ups, and 3 core views (*Speak*, *Diagnose*, *Action Plan*). |
| **3. Voice & Input Processing** | `voice_nlu.py`, `tts.py` | Web Speech API / Wispr Flow dictation, `edge-tts` neural audio + dual LRU cache (`256` server / `64` client) + `SpeechSynthesis` fallback, spoken number normalization, monthly/annual **Ambiguity Guard**, and direct intent routing. |
| **4. Neuro-Symbolic Reasoning Core** | `eligibility.py`, `solver.py`, `ocr_recovery.py` | **A. Eligibility Engine** (4 strict states: `SATISFIED`, `MISSING`, `UNCERTAIN`, `UNSATISFIED` across *Uzhavar Pathukappu*, *PM-KISAN*, *KMUT*); **B. Welfare Dependency Graph** (AND/OR shared requirements); **C. Minimum-Step Solver** (exact branch-and-bound, 5→2 benchmark, cycle detection); **D. Document & Rejection Recovery** (PDF/TXT/PNG/JPG parsing, Patta-Chitta mismatch detection, prompt-injection sanitization, VAO appeal draft). |
| **5. State, Confirmation & Export** | `store.py`, `export_pdf.py`, `contracts.py` | SQLite (WAL mode) with monotonic `state_version`, stale confirmation guards (`409 Conflict` / `403 Forbidden`), version-locked **PDF Action Slip** (ReportLab), `@media print` Action Sheet, and structured JSON packet. |
| **6. Operations, Validation & Deployment** | `main.py`, `Dockerfile`, `docker-compose.yml`, `.github/workflows` | FastAPI + Uvicorn + Pydantic v2, Zero-Key Local Mode, `ENABLE_REAL_GOVT_SUBMISSION=false` safety lock, **12 passed** backend tests (`pytest`), clean frontend build, and `< 20 ms` p95 reasoning latency. |

### Documentation & Artifacts
- **Technical Architecture:** [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- **Demo Video Script (≤ 3 min):** [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md)
- **Pitch Deck (8 pages):** [`docs/JanSeva_Pitch_Deck.pdf`](docs/JanSeva_Pitch_Deck.pdf)

---

## Key Capabilities

### 1. Multilingual Voice & Chatbot Experience
- **5-Language Instant Switching:** Switches 100% of UI copy, scheme names, office desks, dependency graph nodes, and neural voice playback across **English, தமிழ், Tanglish, తెలుగు, and हिन्दी**.
- **Clean Pre-Input Gating:** Step 2 (Diagnosis) and Step 3 (Action Plan) remain hidden until the citizen speaks, types, or clicks a scheme card (`Check This Scheme`), preventing premature `0%` mock progress bars.
- **Chatbot Follow-Up Loop:** Each assistant response surfaces contextual, non-repeating follow-up question cards (`getDynamicFollowUps`) plus a **"Show Different Questions"** toggle—supporting both **voice** (Web Speech API / Wispr Flow) and **typed chat** interchangeably.

### 2. Safety-First NLU & Ambiguity Guard
- **No Silent Guessing:** Ambiguous utterances (e.g., `"My income is 8000"`) trigger a mandatory monthly vs. annual clarification turn before evaluating scheme eligibility.
- **Direct Intent Routing:** Questions about alternative documents (`asks_alt_doc`) or fixing a Patta mismatch (`asks_how_patta`) are answered immediately without forcing an income prompt first.

### 3. Multi-Notice Diagnostic & Anti-Injection
- Inspects 3 built-in rejection notice scenarios (*Madurai Patta/Chitta Survey Mismatch*, *Salem Missing Income/Residence*, *Thanjavur Unmapped Departmental Hold*) as well as uploaded `.pdf`, `.txt`, and `.png`/`.jpg` files.
- Treats all uploaded notice text strictly as untrusted data (`sanitize_untrusted_text`), highlights exact conflicts (`Survey No. 42/3B vs. 42/3A`), generates a 1-click **Copy VAO Request Letter**, and honestly discloses `ERR_IMAGE_OCR_UNCONFIGURED` when host OCR is unavailable.

### 4. Exact Minimum-Step Solver & Verified Exports
- Merges overlapping paperwork across **CM's Uzhavar Pathukappu Thittam**, **PM-KISAN Samman Nidhi**, and **Kalaignar Magalir Urimai Thogai (KMUT)** into the minimum distinct steps.
- Includes an interactive **Welfare Dependency Graph**, a **Checklist Progress Ring** *(document completeness only — final approval rests with government officers)*, **Download Printable Slip (PDF)**, **Print Action Sheet** (`@media print` native Indic script CSS), and **JSON Packet Export**.

---

## Quick Start

### Option 1 — Docker Compose (Recommended)
```bash
docker compose up --build
```
Open **[http://localhost:3000](http://localhost:3000)** — no `.env` or API keys required.

### Option 2 — Local Development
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

## Verified Benchmarks & Testing

Run the full automated backend test suite:
```bash
cd backend
python -m pytest -v tests
```

| Verification / Benchmark | Result |
| :--- | :--- |
| **Backend Automated Suite (`pytest`)** | **12 passed** (unit, security/anti-injection, 5-to-2 optimality, spoken NLU, PDF export, TTS cache, E2E) |
| **Frontend Typecheck & Production Build** | `tsc -b && vite build` passed (`1585 modules transformed`) |
| **Mandatory 5-to-2 Benchmark (`benchmark_abc`)** | 3 schemes, **5** independent requests → **2** distinct actions (`optimality_verified=True`) |
| **Tamil Nadu Live Recovery (`tamil_nadu`)** | 3 schemes, **7** missing requests → **3** distinct actions (`optimality_verified=True`) |
| **Pre-Warmed Greeting TTS (`ta / te / hi / en`)** | HTTP `200` `audio/mpeg` in **`2.38 – 4.29 ms`** |
| **Printable Slip PDF & Consent Guard** | Enforces `409`/`403` stale-consent locks; outputs valid A4 `%PDF` |
| **Local API Reasoning Latency** | `< 20 ms` p95 |

---

## Repository Structure

```text
├── .github/workflows/docker-verify.yml  # CI: pytest + Docker Compose verification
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
│   ├── janseva-architecture.png         # End-to-end system architecture diagram
│   ├── ARCHITECTURE.md                  # Technical design & neuro-symbolic guardrails
│   ├── DEMO_SCRIPT.md                   # <= 3 min YouTube demo walkthrough
│   └── JanSeva_Pitch_Deck.pdf           # 8-page pitch deck
├── Dockerfile & docker-compose.yml      # Single-command boot on port 3000
├── railway.json                         # Railway container deployment config
└── .env.example                         # Safe placeholder template (no secrets needed)
```

---

## Honest Scope & Guardrails
- **Voice Input:** Live microphone transcription uses browser Web Speech API or optional Wispr Flow dictation; typed chat fallback is always available.
- **Image OCR:** Selectable PDFs, `.txt`, and PNG/JPEG metadata work out of the box; image-only scans require `tesseract` on the host (`Dockerfile` / local OS) or escalate cleanly with `ERR_IMAGE_OCR_UNCONFIGURED`.
- **No Fabricated Submissions:** Automated submission to live government portals is disabled by design (`ENABLE_REAL_GOVT_SUBMISSION=false`). Exported PDFs/JSON packets carry explicit verification disclosures.
