# JanSeva Architecture & Verification Overview

## 1. Neuro-Symbolic Separation
JanSeva enforces a strict boundary between probabilistic language processing and deterministic verification:
- **Speech, Audio & NLU Layer (`voice_nlu.py`, `tts.py`, `useVoiceEngine.ts`):** Captures **Tamil, Tanglish, Telugu, Hindi, and English** speech via Web Speech API / optional Wispr Flow dictation, normalizes multilingual spoken numbers and acreage (`_normalize_spoken_numbers`), handles multi-turn unit clarifications, and delivers pre-warmed neural regional audio via `edge-tts` + dual-layer LRU caching (`256` server / `64` client) with offline `SpeechSynthesis` fallback.
- **Deterministic Eligibility & Graph Solver (`eligibility.py`, `solver.py`):** Evaluates versioned Tamil Nadu welfare catalogs (`schemes_tn.json`) into four strict states (`SATISFIED`, `MISSING`, `UNSATISFIED`, `UNCERTAIN`) and computes the exact minimum distinct corrective/acquisition actions via branch-and-bound + exhaustive small-fixture verification.

## 2. Typed Data Contracts & Citizen Exports (`contracts.py`, `export_pdf.py`)
- `CitizenFact`: `value`, `unit`, `provenance`, `confirmation_status`, `confidence`, `version`.
- `Requirement`: `rule_reference`, `source_url`, `rule_version`, `status`, `evidence`, `blocker`.
- `Action`: `action_type`, `document_id`, `prerequisites`, `affected_schemes`, `justification`, plus localized labels.
- `ResolutionPlan`: `ordered_actions`, `unresolved_blockers`, `objective_value`, `missing_request_count`, `distinct_action_count`, `optimality_verified`, `solver_timed_out`, `state_version`.
- **Outputs:** Version-locked A4 Printable Action Slip (`/api/sessions/{session_id}/export/pdf`), print-friendly native script `@media print` UI, and structured JSON packet (`/api/sessions/{session_id}/export`).

## 3. Security, Privacy & Transactional State (`store.py`, `ocr_recovery.py`)
- **Zero-Key Default Boot:** Works 100% locally without external LLM/ASR keys; reports `key not set — running local deterministic mode`.
- **Anti-Injection & Honest OCR Bounds:** Uploaded notice contents are sanitized strictly as data (`sanitize_untrusted_text`). Selectable PDFs, `.txt`, PNG/JPEG metadata, and optional host `tesseract` are parsed safely; unreadable scans cleanly disclose `ERR_IMAGE_OCR_UNCONFIGURED` and escalate rather than fabricating results.
- **Atomic Versioning & Consent Invalidation:** Every fact or document update increments `state_version` in SQLite (WAL mode) and invalidates prior confirmations (`409 Conflict` on stale confirm, `403 Forbidden` on unconfirmed JSON/PDF export).
- **No Fabricated Submissions:** Real government portal submission is disabled (`ENABLE_REAL_GOVT_SUBMISSION=false`), and exported slips/packets carry explicit verification disclosures.
