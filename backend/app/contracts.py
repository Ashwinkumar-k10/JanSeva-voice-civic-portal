"""Typed, validated contracts shared across JanSeva modules."""

from __future__ import annotations

from datetime import datetime, timezone
from enum import Enum
from typing import Any, Literal
from pydantic import BaseModel, Field

LanguageCode = Literal["en", "ta", "tanglish", "te", "hi"]


class FactStatus(str, Enum):
    CONFIRMED = "CONFIRMED"
    PENDING_CLARIFICATION = "PENDING_CLARIFICATION"
    UNCERTAIN = "UNCERTAIN"
    CONFLICTED = "CONFLICTED"


class RequirementStatus(str, Enum):
    SATISFIED = "SATISFIED"
    MISSING = "MISSING"
    UNSATISFIED = "UNSATISFIED"
    UNCERTAIN = "UNCERTAIN"


class WorkflowStage(str, Enum):
    UNDERSTAND = "Understand"
    CLARIFY = "Clarify"
    VERIFY = "Verify"
    RESOLVE = "Resolve"
    CONFIRM = "Confirm"
    EXPORT = "Export"


class ActionType(str, Enum):
    ACQUIRE_DOCUMENT = "ACQUIRE_DOCUMENT"
    CORRECT_RECORD = "CORRECT_RECORD"
    CLARIFY_FACT = "CLARIFY_FACT"
    ESCALATE_OFFICE = "ESCALATE_OFFICE"


class CitizenFact(BaseModel):
    """Typed citizen attribute with provenance, unit, confirmation state, and version."""

    key: str
    label: str
    value: Any = None
    unit: str | None = None
    provenance: Literal["voice", "document", "tap", "system_seed"] = "voice"
    confirmation_status: FactStatus = FactStatus.PENDING_CLARIFICATION
    confidence: float = Field(default=1.0, ge=0.0, le=1.0)
    version: int = Field(default=1, ge=1)
    conflict_note: str | None = None
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class Requirement(BaseModel):
    """Evaluated eligibility or document requirement for a specific welfare scheme."""

    id: str
    scheme_id: str
    scheme_name: str
    label: str
    doc_type: str | None = None
    rule_reference: str
    source_url: str
    rule_version: str
    status: RequirementStatus
    evidence: str
    blocker: str | None = None
    is_mandatory: bool = True
    is_correctable_gap: bool = False


class Action(BaseModel):
    """Minimal atomic step in a consolidated ResolutionPlan."""

    id: str
    label: str
    label_ta: str
    label_tanglish: str = ""
    label_te: str = ""
    label_hi: str = ""
    action_type: ActionType
    document_id: str | None = None
    prerequisites: list[str] = Field(default_factory=list)
    affected_schemes: list[str] = Field(default_factory=list)
    satisfies_request_count: int = Field(default=1, ge=0)
    cost: float = Field(default=1.0, ge=0.0)
    justification: str
    office_channel: str = "Authorized e-Sevai / CSC Centre"


class GraphNode(BaseModel):
    id: str
    kind: Literal["scheme", "requirement", "document", "action"]
    label: str
    status: str
    x: float = 0.0
    y: float = 0.0
    meta: dict[str, Any] = Field(default_factory=dict)


class GraphEdge(BaseModel):
    id: str
    source: str
    target: str
    relation: Literal["REQUIRES_AND", "REQUIRES_OR", "SATISFIED_BY", "PREREQUISITE"]
    active: bool = True
    satisfied: bool = False


class ResolutionPlan(BaseModel):
    """Validated optimal plan returned by the deterministic solver."""

    ordered_actions: list[Action] = Field(default_factory=list)
    unresolved_blockers: list[str] = Field(default_factory=list)
    objective_value: float = 0.0
    missing_request_count: int = 0
    distinct_action_count: int = 0
    duplicate_requests_eliminated: int = 0
    evidence_references: list[str] = Field(default_factory=list)
    state_version: int = 1
    optimality_verified: bool = True
    solver_timed_out: bool = False
    solver_time_ms: float = 0.0
    readiness_percent: int = Field(default=0, ge=0, le=100)
    readiness_blocked: bool = True
    readiness_disclaimer: str = (
        "Measures document & pre-submission validation completeness only — not government approval probability."
    )
    visit_disclaimer: str = (
        "Consolidates overlapping document requests; separate department verification queues may still require distinct visits."
    )
    graph_nodes: list[GraphNode] = Field(default_factory=list)
    graph_edges: list[GraphEdge] = Field(default_factory=list)


class RejectionDiagnosis(BaseModel):
    notice_id: str
    detected_reason_code: str
    plain_explanation_en: str
    plain_explanation_ta: str
    plain_explanation_tanglish: str
    plain_explanation_te: str = ""
    plain_explanation_hi: str = ""
    mapped_requirement_ids: list[str] = Field(default_factory=list)
    escalated_to_official: bool = False
    escalation_guidance: str | None = None
    cross_document_conflicts: list[str] = Field(default_factory=list)
    appeal_draft_en: str = ""
    appeal_draft_ta: str = ""
    untrusted_data_sanitized: bool = True


class ClarificationPrompt(BaseModel):
    id: str
    fact_key: str
    question_en: str
    question_ta: str
    question_tanglish: str
    question_te: str = ""
    question_hi: str = ""
    reason: Literal["AMBIGUOUS_UNIT", "LOW_CONFIDENCE_ASR", "CONFLICTING_RECORD", "CONSEQUENTIAL_CONFIRM"]
    options: list[dict[str, Any]] = Field(default_factory=list)


class SchemeEvaluationSummary(BaseModel):
    scheme_id: str
    scheme_name: str
    scheme_name_ta: str
    scheme_name_tanglish: str = ""
    scheme_name_te: str = ""
    scheme_name_hi: str = ""
    source_url: str
    rule_version: str
    review_date: str
    is_synthetic_benchmark: bool = False
    overall_status: RequirementStatus
    satisfied_count: int
    missing_count: int
    unsatisfied_count: int
    uncertain_count: int
    requirements: list[Requirement] = Field(default_factory=list)


class WorkflowSession(BaseModel):
    session_id: str
    citizen_masked_id: str
    language: LanguageCode = "en"
    stage: WorkflowStage = WorkflowStage.UNDERSTAND
    state_version: int = 1
    consent_granted: bool = False
    consent_plan_version: int | None = None
    confirmed_export_ready: bool = False
    active_mode: Literal["tamil_nadu", "benchmark_abc"] = "tamil_nadu"
    facts: dict[str, CitizenFact] = Field(default_factory=dict)
    available_documents: list[str] = Field(default_factory=list)
    unobtainable_documents: list[str] = Field(default_factory=list)
    pending_clarifications: list[ClarificationPrompt] = Field(default_factory=list)
    rejection_diagnosis: RejectionDiagnosis | None = None
    scheme_summaries: list[SchemeEvaluationSummary] = Field(default_factory=list)
    resolution_plan: ResolutionPlan = Field(default_factory=ResolutionPlan)
    assistant_reply_en: str = ""
    assistant_reply_ta: str = ""
    assistant_reply_tanglish: str = ""
    assistant_reply_te: str = ""
    assistant_reply_hi: str = ""
    transcript_history: list[dict[str, Any]] = Field(default_factory=list)
    llm_mode: str = "key not set — running local deterministic mode"
    asr_mode: str = "browser_web_speech_and_wispr_compatible"
    simulated_submission_note: str = (
        "Prototype simulation only: real government portal submissions are disabled; no official acknowledgement is fabricated."
    )


class VoiceUtteranceRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000)
    language: LanguageCode = "en"
    asr_confidence: float = Field(default=0.92, ge=0.0, le=1.0)
    noise_level_db: float = Field(default=35.0, ge=0.0, le=120.0)
    source: Literal["web_speech", "wispr_flow", "text_fallback", "tap_preset"] = "web_speech"


class ClarifyFactRequest(BaseModel):
    fact_key: str
    value: Any
    unit: str | None = None
    expected_state_version: int | None = None


class NoticeSubmissionRequest(BaseModel):
    preset_id: str | None = None
    raw_text: str | None = Field(default=None, max_length=12000)
    grant_consent: bool = True


class DocumentUpdateRequest(BaseModel):
    document_id: str
    available: bool
    obtainable: bool = True
    expected_state_version: int | None = None


class ConfirmPlanRequest(BaseModel):
    confirm: bool = True
    spoken_confirmation_text: str = "Yes, everything looks right. Please prepare my packet."
    expected_state_version: int


class ModeSwitchRequest(BaseModel):
    mode: Literal["tamil_nadu", "benchmark_abc"]
    language: LanguageCode | None = None


class TTSRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=1000)
    language: LanguageCode = "en"
