# JanSeva — Experimental Results, Ablation & Dashboard Gallery

This folder contains reproducible benchmark measurements, ablation charts, and live UI captures from the local zero-key JanSeva server (`uvicorn app.main:app --host 127.0.0.1 --port 3000`).

## Files
- [`benchmark_ablation.png`](benchmark_ablation.png) — 2-panel chart comparing naive checklist vs. JanSeva Exact Branch-and-Bound solver step reduction (`-60%` / `-57%`) and measured local inference latencies (`< 60 ms` p95 vs. `500 ms` SLA).
- [`benchmark_results.json`](benchmark_results.json) — Raw JSON output from `/api/benchmark` and 25+ timed API requests.
- [`01_clean_landing_and_schemes.png`](01_clean_landing_and_schemes.png) — Zero-clutter civic landing state with pre-input gating and interactive **"Check This Scheme"** cards.
- [`02_chatbot_ambiguity_and_followups.png`](02_chatbot_ambiguity_and_followups.png) — English Ambiguity Guard (`₹8,000` monthly vs. yearly clarification) and dynamic non-repeating follow-up cards.
- [`03_hindi_multilingual_ui.png`](03_hindi_multilingual_ui.png) — Instant full-page switch to **Hindi (`हिन्दी`)** with native query handling.
- [`04_dependency_graph_and_100pct_slip.png`](04_dependency_graph_and_100pct_slip.png) — Completed **100% Action Plan**, confirmed PDF slip export, and expanded **Interactive Welfare Dependency Graph**.
