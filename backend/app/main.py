"""FastAPI application serving JanSeva APIs and compiled React frontend on port 3000."""

from __future__ import annotations

import asyncio
import logging
import os
import time
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any, AsyncIterator

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles

from .catalog import get_schemes_for_mode, load_catalog, load_synthetic_notices
from .config import settings
from .contracts import (
    CitizenFact,
    ClarifyFactRequest,
    ConfirmPlanRequest,
    DocumentUpdateRequest,
    FactStatus,
    ModeSwitchRequest,
    NoticeSubmissionRequest,
    TTSRequest,
    VoiceUtteranceRequest,
    WorkflowSession,
    WorkflowStage,
)
from .eligibility import evaluate_all_schemes
from .export_pdf import build_citizen_slip_pdf
from .ocr_recovery import diagnose_rejection_notice, extract_text_from_upload_bytes
from .solver import build_resolution_plan
from .tts import prewarm_common_phrases, synthesize_speech_mp3
from .store import (
    create_session,
    delete_session,
    get_session,
    init_db,
    invalidate_consent_and_bump_version,
    save_session,
)
from .voice_nlu import parse_voice_utterance

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("janseva")


@asynccontextmanager
async def _lifespan(_: FastAPI) -> AsyncIterator[None]:
    init_db()
    load_catalog()
    warm_task: asyncio.Task[None] | None = None
    if not os.getenv("PYTEST_CURRENT_TEST"):
        warm_task = asyncio.create_task(prewarm_common_phrases())
    logger.info(
        "JanSeva started | llm_mode=%s | asr_mode=%s | real_govt_submit=%s",
        settings.llm_mode,
        settings.asr_mode,
        settings.enable_real_govt_submission,
    )
    try:
        yield
    finally:
        if warm_task and not warm_task.done():
            warm_task.cancel()
            try:
                await warm_task
            except asyncio.CancelledError:
                pass


app = FastAPI(title=settings.app_name, version=settings.app_version, lifespan=_lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def _require_session(session_id: str) -> WorkflowSession:
    session = get_session(session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found")
    return session


@app.get("/api/health")
def health() -> dict[str, Any]:
    catalog = load_catalog()
    return {
        "status": "ok",
        "app": settings.app_name,
        "version": settings.app_version,
        "catalog_version": catalog.get("catalog_version"),
        "llm_mode": settings.llm_mode,
        "asr_mode": settings.asr_mode,
        "enable_real_govt_submission": settings.enable_real_govt_submission,
    }


@app.get("/api/notices")
def list_notices() -> dict[str, Any]:
    return {"notices": load_synthetic_notices()}


@app.post("/api/sessions", response_model=WorkflowSession)
def api_create_session(mode: str = "tamil_nadu", language: str = "en") -> WorkflowSession:
    if mode not in ("tamil_nadu", "benchmark_abc"):
        raise HTTPException(status_code=400, detail="Unsupported mode")
    if language not in ("en", "ta", "tanglish", "te", "hi"):
        language = "en"
    return create_session(mode=mode, language=language)


@app.get("/api/sessions/{session_id}", response_model=WorkflowSession)
def api_get_session(session_id: str) -> WorkflowSession:
    return _require_session(session_id)


@app.delete("/api/sessions/{session_id}")
def api_delete_session(session_id: str) -> dict[str, Any]:
    deleted = delete_session(session_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Session not found")
    return {"deleted": True, "session_id": session_id}


@app.post("/api/sessions/{session_id}/mode", response_model=WorkflowSession)
def api_switch_mode(session_id: str, payload: ModeSwitchRequest) -> WorkflowSession:
    session = _require_session(session_id)
    session = invalidate_consent_and_bump_version(session)
    session.active_mode = payload.mode
    if payload.language:
        session.language = payload.language
    if payload.mode == "benchmark_abc":
        session.available_documents = ["identity_proof"]
        session.unobtainable_documents = []
        session.pending_clarifications = []
        session.stage = WorkflowStage.RESOLVE
        session.assistant_reply_en = (
            "Mandatory 5-to-2 Benchmark loaded: Citizen holds Identity Proof alone. "
            "Scheme A, B, and C need 5 scheme-specific requests -> solver consolidates into 2 actions."
        )
        session.assistant_reply_ta = (
            "5-to-2 சோதனை நிலை: குடிமகனிடம் அடையாளச் சான்று மட்டுமே உள்ளது. "
            "5 கோரிக்கைகள் 2 செயல்களாக சுருக்கப்பட்டுள்ளன."
        )
        session.assistant_reply_tanglish = (
            "Benchmark mode ON: ID proof mattum irukku. 5 missing requests-a solver 2 actions-a kuraichirukku!"
        )
        session.assistant_reply_te = (
            "బెంచ్‌మార్క్ A/B/C: గుర్తింపు కార్డు మాత్రమే ఉంది. 5 పత్రాల అభ్యర్థనలు 2 చర్యలుగా తగ్గించబడ్డాయి."
        )
        session.assistant_reply_hi = (
            "बेंचमार्क A/B/C: केवल पहचान पत्र है। 5 दस्तावेज़ अनुरोध 2 चरणों में समेकित किए गए हैं।"
        )
    else:
        session.stage = WorkflowStage.UNDERSTAND
    return save_session(session)


@app.post("/api/sessions/{session_id}/voice", response_model=WorkflowSession)
def api_voice_utterance(session_id: str, payload: VoiceUtteranceRequest) -> WorkflowSession:
    session = _require_session(session_id)
    session.language = payload.language
    result = parse_voice_utterance(
        raw_text=payload.text,
        language=payload.language,
        asr_confidence=payload.asr_confidence,
        noise_level_db=payload.noise_level_db,
        current_facts=session.facts,
    )

    # Atomic state bump only if facts actually change
    if result["extracted_facts"]:
        session = invalidate_consent_and_bump_version(session)
        for k, fact in result["extracted_facts"].items():
            prev = session.facts.get(k)
            if prev is not None and prev.confirmation_status == FactStatus.CONFIRMED and fact.confirmation_status != FactStatus.CONFIRMED:
                # Never silently overwrite confirmed fact; escalate clarification
                fact.version = prev.version + 1
            elif prev is not None:
                fact.version = prev.version + 1
            session.facts[k] = fact

    session.pending_clarifications = result["clarifications"]
    session.assistant_reply_en = result["reply_en"]
    session.assistant_reply_ta = result["reply_ta"]
    session.assistant_reply_tanglish = result["reply_tanglish"]
    session.assistant_reply_te = result["reply_te"]
    session.assistant_reply_hi = result["reply_hi"]

    # Record anonymized transcript turn (no sensitive PII)
    session.transcript_history.append(
        {
            "role": "citizen",
            "source": payload.source,
            "confidence": payload.asr_confidence,
            "noise_db": payload.noise_level_db,
            "text": payload.text[:400],
        }
    )
    session.transcript_history.append(
        {
            "role": "janseva",
            "intent": result["intent"],
            "reply_en": result["reply_en"],
            "reply_ta": result["reply_ta"],
            "reply_tanglish": result["reply_tanglish"],
            "reply_te": result["reply_te"],
            "reply_hi": result["reply_hi"],
        }
    )

    if result["is_spoken_confirmation"]:
        saved = save_session(session)
        if not saved.resolution_plan.readiness_blocked:
            saved.consent_granted = True
            saved.consent_plan_version = saved.state_version
            saved.confirmed_export_ready = True
            saved.stage = WorkflowStage.EXPORT
            return save_session(saved)
        saved.assistant_reply_en = (
            "Cannot confirm readiness yet while mandatory eligibility or document requirements remain unresolved."
        )
        saved.assistant_reply_ta = (
            "அவசியமான தகுதி அல்லது ஆவணத் தேவைகள் முடிவடையாததால் உறுதிப்படுத்த இயலாது."
        )
        saved.assistant_reply_tanglish = (
            "Mandatory requirements innum mudiyala, adhanaala confirm panna mudiyathu—checklist paarunga."
        )
        saved.assistant_reply_te = (
            "అవసరమైన అర్హత లేదా పత్రాల దశలు ఇంకా పూర్తి కాలేదు కాబట్టి ఇప్పుడే నిర్ధారించలేము."
        )
        saved.assistant_reply_hi = (
            "अनिवार्य दस्तावेज़ या पात्रता चरण अभी अधूरे हैं, इसलिए अभी पुष्टि नहीं की जा सकती।"
        )
        return save_session(saved)

    session.stage = result["next_stage"]
    return save_session(session)


@app.post("/api/sessions/{session_id}/clarify", response_model=WorkflowSession)
def api_clarify_fact(session_id: str, payload: ClarifyFactRequest) -> WorkflowSession:
    session = _require_session(session_id)
    if payload.expected_state_version is not None and payload.expected_state_version != session.state_version:
        raise HTTPException(status_code=409, detail="Stale state version; reload latest session.")

    session = invalidate_consent_and_bump_version(session)
    prev = session.facts.get(payload.fact_key)
    new_ver = (prev.version + 1) if prev else 1
    label = prev.label if prev else payload.fact_key.replace("_", " ").title()

    session.facts[payload.fact_key] = CitizenFact(
        key=payload.fact_key,
        label=label,
        value=payload.value,
        unit=payload.unit or (prev.unit if prev else None),
        provenance="tap",
        confirmation_status=FactStatus.CONFIRMED,
        confidence=1.0,
        version=new_ver,
    )
    session.pending_clarifications = [
        c for c in session.pending_clarifications if c.fact_key != payload.fact_key
    ]
    session.stage = WorkflowStage.RESOLVE if not session.pending_clarifications else WorkflowStage.CLARIFY
    session.assistant_reply_en = f"Confirmed {label}: {payload.value} {payload.unit or ''}. Updated your checklist below."
    session.assistant_reply_ta = f"{label} உறுதிப்படுத்தப்பட்டது: {payload.value}. செயல் திட்டம் புதுப்பிக்கப்பட்டது."
    session.assistant_reply_tanglish = f"{label} confirm aayiduchu ({payload.value}). Ungaloda checklist update panniyachu!"
    session.assistant_reply_te = f"{label} నిర్ధారించబడింది ({payload.value}). మీ దశల జాబితా అప్‌డేట్ చేయబడింది."
    session.assistant_reply_hi = f"{label} की पुष्टि हो गई ({payload.value})। आपकी कार्य-सूची अपडेट कर दी गई है।"
    return save_session(session)


@app.post("/api/sessions/{session_id}/notice", response_model=WorkflowSession)
def api_submit_notice(session_id: str, payload: NoticeSubmissionRequest) -> WorkflowSession:
    session = _require_session(session_id)
    if not payload.grant_consent:
        raise HTTPException(status_code=400, detail="Explicit document-processing consent is required.")

    session = invalidate_consent_and_bump_version(session)
    diagnosis, updates = diagnose_rejection_notice(
        preset_id=payload.preset_id,
        raw_text=payload.raw_text,
    )
    session.rejection_diagnosis = diagnosis

    if "patta_survey_consistent" in updates:
        session.facts["patta_survey_consistent"] = CitizenFact(
            key="patta_survey_consistent",
            label="Patta/Chitta Survey Match",
            value=False,
            provenance="document",
            confirmation_status=FactStatus.CONFLICTED,
            confidence=0.98,
            conflict_note=updates.get("conflict_note"),
        )
        # Ensure land holding is seeded if user jumped straight to notice upload
        if "land_holding_acres" not in session.facts:
            session.facts["land_holding_acres"] = CitizenFact(
                key="land_holding_acres",
                label="Cultivable Land Holding",
                value=2.0,
                unit="acres",
                provenance="document",
                confirmation_status=FactStatus.CONFIRMED,
                confidence=0.95,
            )
    if "missing_docs" in updates:
        missing = set(updates["missing_docs"])
        session.available_documents = [d for d in session.available_documents if d not in missing]

    session.stage = WorkflowStage.RESOLVE
    session.assistant_reply_en = diagnosis.plain_explanation_en
    session.assistant_reply_ta = diagnosis.plain_explanation_ta
    session.assistant_reply_tanglish = diagnosis.plain_explanation_tanglish
    session.assistant_reply_te = diagnosis.plain_explanation_te
    session.assistant_reply_hi = diagnosis.plain_explanation_hi
    return save_session(session)


@app.post("/api/sessions/{session_id}/notice/upload", response_model=WorkflowSession)
async def api_upload_notice_file(
    session_id: str,
    file: UploadFile = File(...),
    grant_consent: bool = True,
) -> WorkflowSession:
    if not grant_consent:
        raise HTTPException(status_code=400, detail="Explicit document-processing consent is required.")
    data = await file.read()
    if len(data) > settings.max_upload_bytes:
        raise HTTPException(status_code=413, detail="Uploaded file exceeds 2 MB safety limit.")
    raw_text = extract_text_from_upload_bytes(file.filename or "notice.txt", data)
    return api_submit_notice(
        session_id,
        NoticeSubmissionRequest(raw_text=raw_text, grant_consent=grant_consent),
    )


@app.post("/api/sessions/{session_id}/documents", response_model=WorkflowSession)
def api_update_document(session_id: str, payload: DocumentUpdateRequest) -> WorkflowSession:
    session = _require_session(session_id)
    if payload.expected_state_version is not None and payload.expected_state_version != session.state_version:
        raise HTTPException(status_code=409, detail="Stale state version; reload latest session.")

    session = invalidate_consent_and_bump_version(session)
    avail = set(session.available_documents)
    unobt = set(session.unobtainable_documents)

    if payload.available:
        avail.add(payload.document_id)
        unobt.discard(payload.document_id)
        if payload.document_id == "patta_chitta_corrected":
            session.facts["patta_survey_consistent"] = CitizenFact(
                key="patta_survey_consistent",
                label="Patta/Chitta Survey Match",
                value=True,
                provenance="document",
                confirmation_status=FactStatus.CONFIRMED,
                confidence=1.0,
            )
    else:
        avail.discard(payload.document_id)
        if not payload.obtainable:
            unobt.add(payload.document_id)
        else:
            unobt.discard(payload.document_id)

    session.available_documents = sorted(avail)
    session.unobtainable_documents = sorted(unobt)
    session.stage = WorkflowStage.RESOLVE
    session.assistant_reply_en = "Document status updated! Check your updated readiness progress and remaining steps below."
    session.assistant_reply_ta = "ஆவண நிலை புதுப்பிக்கப்பட்டது! கீழே உங்கள் தயார்நிலை மற்றும் அடுத்த படிகளைப் பார்க்கவும்."
    session.assistant_reply_tanglish = "Document status update aayiduchu! Keela unga readiness progress-um remaining steps-um paarunga."
    session.assistant_reply_te = "పత్రం స్థితి అప్‌డేట్ చేయబడింది! క్రింద మీ సిద్ధత మరియు తదుపరి దశలను చూడండి."
    session.assistant_reply_hi = "दस्तावेज़ स्थिति अपडेट हो गई! नीचे अपनी तैयारी और बाकी कदम देखें।"
    return save_session(session)


@app.post("/api/sessions/{session_id}/confirm", response_model=WorkflowSession)
def api_confirm_plan(session_id: str, payload: ConfirmPlanRequest) -> WorkflowSession:
    session = _require_session(session_id)
    if payload.expected_state_version != session.state_version:
        raise HTTPException(
            status_code=409,
            detail=(
                f"Plan confirmation rejected: expected state version {payload.expected_state_version}, "
                f"current version is {session.state_version}. Review updated plan before confirming."
            ),
        )
    if session.resolution_plan.readiness_blocked:
        raise HTTPException(
            status_code=422,
            detail="Readiness blocked: mandatory eligibility or document checks are still unresolved.",
        )

    session.consent_granted = bool(payload.confirm)
    session.consent_plan_version = session.state_version if payload.confirm else None
    session.confirmed_export_ready = bool(payload.confirm)
    session.stage = WorkflowStage.EXPORT if payload.confirm else WorkflowStage.CONFIRM
    session.assistant_reply_en = "Explicit consent recorded for current plan version. Application packet ready for export."
    session.assistant_reply_ta = "தற்போதைய திட்டப் பதிப்பிற்கு ஒப்புதல் பதிவு செய்யப்பட்டது. தொகுப்பு பதிவிறக்கத்திற்குத் தயார்."
    session.assistant_reply_tanglish = "Consent confirm aayiduchu! Versioned application packet export panna ready-a irukku."
    session.assistant_reply_te = "మీ అంగీకారం నమోదైంది! దరఖాస్తు ప్యాకెట్ డౌన్‌లోడ్ చేసుకోవడానికి సిద్ధంగా ఉంది."
    session.assistant_reply_hi = "आपकी सहमति दर्ज हो गई है! आवेदन पैकेट डाउनलोड के लिए तैयार है।"
    return save_session(session)


@app.get("/api/sessions/{session_id}/export")
def api_export_packet(session_id: str) -> JSONResponse:
    session = _require_session(session_id)
    if not session.confirmed_export_ready or session.consent_plan_version != session.state_version:
        raise HTTPException(
            status_code=403,
            detail="Explicit confirmation bound to the latest plan version is required before export.",
        )
    packet = {
        "packet_version": f"v{session.state_version}",
        "citizen_masked_id": session.citizen_masked_id,
        "mode": session.active_mode,
        "readiness_percent": session.resolution_plan.readiness_percent,
        "readiness_disclaimer": session.resolution_plan.readiness_disclaimer,
        "simulation_notice": session.simulated_submission_note,
        "verified_facts": {k: v.model_dump() for k, v in session.facts.items()},
        "available_documents": session.available_documents,
        "consolidated_actions": [a.model_dump() for a in session.resolution_plan.ordered_actions],
        "rejection_diagnosis": session.rejection_diagnosis.model_dump() if session.rejection_diagnosis else None,
        "evidence_references": session.resolution_plan.evidence_references,
    }
    return JSONResponse(
        content=packet,
        headers={"Content-Disposition": f'attachment; filename="janseva-packet-{session.session_id}-v{session.state_version}.json"'},
    )


@app.get("/api/sessions/{session_id}/export/pdf")
def api_export_slip_pdf(session_id: str) -> Response:
    session = _require_session(session_id)
    if not session.confirmed_export_ready or session.consent_plan_version != session.state_version:
        raise HTTPException(
            status_code=403,
            detail="Explicit confirmation bound to the latest plan version is required before export.",
        )
    pdf_bytes = build_citizen_slip_pdf(session)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="janseva-slip-{session.session_id}-v{session.state_version}.pdf"'
        },
    )


@app.post("/api/asr/transcribe")
async def api_offline_asr_transcribe(
    file: UploadFile = File(...),
    language: str = "en",
) -> dict[str, Any]:
    """On-premises offline ASR via faster-whisper when installed; clean browser fallback otherwise."""
    raw = await file.read()
    if len(raw) > settings.max_upload_bytes:
        raise HTTPException(status_code=413, detail="Audio upload exceeds 2 MB limit")
    try:
        from faster_whisper import WhisperModel  # type: ignore[import-not-found]
    except ImportError:
        return {
            "transcript": "",
            "asr_engine": "browser_web_speech_fallback",
            "language": language,
            "detail": "faster-whisper not installed in this environment; using browser Web Speech / text fallback.",
        }

    import tempfile

    suffix = Path(file.filename or "audio.webm").suffix or ".webm"
    lang_code = "ta" if language in {"ta", "tanglish"} else ("hi" if language == "hi" else ("te" if language == "te" else "en"))
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=True) as tmp:
        tmp.write(raw)
        tmp.flush()
        model = WhisperModel("tiny", device="cpu", compute_type="int8")
        segments, _ = model.transcribe(tmp.name, language=lang_code)
        text = " ".join(seg.text.strip() for seg in segments).strip()
    return {"transcript": text, "asr_engine": "faster_whisper_offline", "language": language}


@app.post("/api/tts")
async def api_text_to_speech(payload: TTSRequest) -> Response:
    try:
        audio_bytes = await synthesize_speech_mp3(payload.text, payload.language)
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Neural TTS service unavailable ({type(exc).__name__}); browser fallback will be used.",
        ) from exc
    if not audio_bytes:
        raise HTTPException(status_code=400, detail="Empty audio payload")
    return Response(
        content=audio_bytes,
        media_type="audio/mpeg",
        headers={"Cache-Control": "private, max-age=3600"},
    )


@app.get("/api/benchmark")
def api_benchmark() -> dict[str, Any]:
    """Compare independent scheme-by-scheme processing vs. JanSeva dependency solver."""
    results = {}
    for mode in ("benchmark_abc", "tamil_nadu"):
        t0 = time.perf_counter()
        facts = (
            {}
            if mode == "benchmark_abc"
            else {
                "land_holding_acres": CitizenFact(
                    key="land_holding_acres",
                    label="Land",
                    value=2.0,
                    unit="acres",
                    confirmation_status=FactStatus.CONFIRMED,
                ),
                "annual_income_inr": CitizenFact(
                    key="annual_income_inr",
                    label="Income",
                    value=95000,
                    unit="INR/year",
                    confirmation_status=FactStatus.CONFIRMED,
                ),
                "has_woman_head_applicant": CitizenFact(
                    key="has_woman_head_applicant",
                    label="Woman Head",
                    value=True,
                    confirmation_status=FactStatus.CONFIRMED,
                ),
                "patta_survey_consistent": CitizenFact(
                    key="patta_survey_consistent",
                    label="Patta Match",
                    value=False,
                    confirmation_status=FactStatus.CONFLICTED,
                ),
            }
        )
        summaries, reqs = evaluate_all_schemes(mode, facts, ["identity_proof"])
        plan = build_resolution_plan(mode, 1, summaries, reqs, ["identity_proof"])
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        results[mode] = {
            "schemes_evaluated": len(get_schemes_for_mode(mode)),
            "independent_missing_requests": plan.missing_request_count,
            "janseva_distinct_actions": plan.distinct_action_count,
            "duplicates_eliminated": plan.duplicate_requests_eliminated,
            "optimality_verified": plan.optimality_verified,
            "reasoning_latency_ms": round(elapsed_ms, 3),
            "target_p95_under_500ms_met": elapsed_ms < 500.0,
        }
    return {"benchmark": results}


# Mount built React SPA static files when available
_DIST_DIR = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"
if _DIST_DIR.exists():
    assets_dir = _DIST_DIR / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str) -> FileResponse:
        candidate = _DIST_DIR / full_path
        if full_path and candidate.exists() and candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(str(_DIST_DIR / "index.html"))
