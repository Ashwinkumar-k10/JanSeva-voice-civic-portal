"""Transactional SQLite session persistence with atomic versioning and consent invalidation."""

from __future__ import annotations

import json
import sqlite3
import uuid
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator

from .config import settings
from .contracts import (
    CitizenFact,
    FactStatus,
    WorkflowSession,
    WorkflowStage,
)
from .eligibility import evaluate_all_schemes
from .solver import build_resolution_plan


_INITIALIZED_PATHS: set[str] = set()


def _ensure_db_dir(db_path: str) -> None:
    if db_path != ":memory:":
        Path(db_path).parent.mkdir(parents=True, exist_ok=True)


@contextmanager
def get_conn(db_path: str | None = None) -> Iterator[sqlite3.Connection]:
    path = db_path or settings.database_path
    _ensure_db_dir(path)
    conn = sqlite3.connect(path, timeout=10.0, isolation_level="IMMEDIATE")
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db(db_path: str | None = None) -> None:
    path = db_path or settings.database_path
    if path != ":memory:" and path in _INITIALIZED_PATHS:
        return
    with get_conn(path) as conn:
        if path != ":memory:":
            conn.execute("PRAGMA journal_mode=WAL")
            conn.execute("PRAGMA synchronous=NORMAL")
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS sessions (
                session_id TEXT PRIMARY KEY,
                state_version INTEGER NOT NULL,
                payload_json TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
    if path != ":memory:":
        _INITIALIZED_PATHS.add(path)


def _recompute_session(session: WorkflowSession) -> WorkflowSession:
    """Re-run deterministic eligibility & exact graph solver whenever facts/docs change."""
    summaries, all_reqs = evaluate_all_schemes(
        mode=session.active_mode,
        facts=session.facts,
        available_documents=session.available_documents,
        unobtainable_documents=session.unobtainable_documents,
    )
    plan = build_resolution_plan(
        mode=session.active_mode,
        state_version=session.state_version,
        summaries=summaries,
        requirements=all_reqs,
        available_documents=session.available_documents,
        unobtainable_documents=session.unobtainable_documents,
    )
    session.scheme_summaries = summaries
    session.resolution_plan = plan
    session.llm_mode = settings.llm_mode
    session.asr_mode = settings.asr_mode

    # Consent invalidation rule: confirmation only valid if state_version matches & unblocked
    if session.consent_plan_version != session.state_version or plan.readiness_blocked:
        session.confirmed_export_ready = False
        if session.consent_plan_version is not None and session.consent_plan_version != session.state_version:
            session.consent_granted = False
            session.consent_plan_version = None

    return session


def create_session(
    mode: str = "tamil_nadu",
    language: str = "tanglish",
    db_path: str | None = None,
) -> WorkflowSession:
    init_db(db_path)
    sid = f"js-{uuid.uuid4().hex[:10]}"
    masked_id = f"CIT-TN-{uuid.uuid4().hex[:4].upper()}"

    if mode == "benchmark_abc":
        facts = {}
        avail_docs = ["identity_proof"]
        reply_en = "Benchmark A/B/C loaded: citizen holds Identity Proof alone. 5 requests consolidate into 2 actions."
        reply_ta = "மாதிரி A/B/C சோதனை தயார்: அடையாளச் சான்று மட்டும் உள்ளது. 5 கோரிக்கைகள் 2 செயல்களாக சுருக்கப்படும்."
        reply_tanglish = "Benchmark A/B/C ready: Citizen kitta ID proof mattum irukku. 5 requests 2 actions-a consolidate aaguthu."
        reply_te = "బెంచ్‌మార్క్ A/B/C సిద్ధం: గుర్తింపు కార్డు మాత్రమే ఉంది. 5 అభ్యర్థనలు 2 చర్యలుగా తగ్గించబడ్డాయి."
        reply_hi = "बेंचमार्क A/B/C तैयार: केवल पहचान पत्र उपलब्ध है। 5 अनुरोध 2 कार्यों में समेकित किए गए हैं।"
    else:
        facts = {
            "has_woman_head_applicant": CitizenFact(
                key="has_woman_head_applicant",
                label="Woman Head in Household",
                value=True,
                provenance="system_seed",
                confirmation_status=FactStatus.CONFIRMED,
                confidence=1.0,
            ),
        }
        avail_docs = ["identity_proof"]
        reply_en = (
            "Hello! Tap the microphone and tell me your problem—for example, a rejected subsidy or missing certificate."
        )
        reply_ta = (
            "வணக்கம்! மைக் பட்டனைத் தட்டி உங்கள் மானிய நிராகரிப்பு அல்லது சான்றிதழ் சிக்கலைக் கூறுங்கள்."
        )
        reply_tanglish = (
            "Vanakkam! Mic tap panni unga welfare subsidy problem illa rejection reason-a Tamil / Tanglish-la sollunga."
        )
        reply_te = (
            "నమస్కారం! మైక్ నొక్కి మీ సబ్సిడీ తిరస్కరణ లేదా అవసరమైన సర్టిఫికేట్ సమస్యను తెలుగులో చెప్పండి."
        )
        reply_hi = (
            "नमस्ते! माइक दबाएं और बताएं कि किस सरकारी योजना या दस्तावेज़ में समस्या आ रही है।"
        )

    session = WorkflowSession(
        session_id=sid,
        citizen_masked_id=masked_id,
        language=language,  # type: ignore[arg-type]
        stage=WorkflowStage.UNDERSTAND,
        state_version=1,
        active_mode=mode,  # type: ignore[arg-type]
        facts=facts,
        available_documents=avail_docs,
        assistant_reply_en=reply_en,
        assistant_reply_ta=reply_ta,
        assistant_reply_tanglish=reply_tanglish,
        assistant_reply_te=reply_te,
        assistant_reply_hi=reply_hi,
    )
    return save_session(session, db_path=db_path)


def get_session(session_id: str, db_path: str | None = None) -> WorkflowSession | None:
    init_db(db_path)
    with get_conn(db_path) as conn:
        row = conn.execute(
            "SELECT payload_json FROM sessions WHERE session_id = ?", (session_id,)
        ).fetchone()
    if not row:
        return None
    return WorkflowSession.model_validate_json(row["payload_json"])


def save_session(session: WorkflowSession, db_path: str | None = None) -> WorkflowSession:
    session = _recompute_session(session)
    init_db(db_path)
    from datetime import datetime, timezone

    now = datetime.now(timezone.utc).isoformat()
    with get_conn(db_path) as conn:
        conn.execute(
            """
            INSERT INTO sessions (session_id, state_version, payload_json, updated_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(session_id) DO UPDATE SET
                state_version = excluded.state_version,
                payload_json = excluded.payload_json,
                updated_at = excluded.updated_at
            """,
            (session.session_id, session.state_version, session.model_dump_json(), now),
        )
    return session


def delete_session(session_id: str, db_path: str | None = None) -> bool:
    init_db(db_path)
    with get_conn(db_path) as conn:
        cur = conn.execute("DELETE FROM sessions WHERE session_id = ?", (session_id,))
        return cur.rowcount > 0


def invalidate_consent_and_bump_version(session: WorkflowSession) -> WorkflowSession:
    """Atomic version bump that invalidates prior consent & plans upon material change."""
    session.state_version += 1
    session.consent_granted = False
    session.consent_plan_version = None
    session.confirmed_export_ready = False
    return session
