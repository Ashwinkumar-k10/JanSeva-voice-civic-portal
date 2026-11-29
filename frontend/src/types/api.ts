export type LanguageMode = "en" | "ta" | "tanglish" | "te" | "hi";
export type ActiveMode = "tamil_nadu" | "benchmark_abc";

export type RequirementStatus = "SATISFIED" | "MISSING" | "UNSATISFIED" | "UNCERTAIN";

export interface CitizenFact {
  key: string;
  label: string;
  value: unknown;
  unit?: string | null;
  provenance: string;
  confirmation_status: "CONFIRMED" | "PENDING_CLARIFICATION" | "UNCERTAIN" | "CONFLICTED";
  confidence: number;
  version: number;
  conflict_note?: string | null;
  updated_at: string;
}

export interface Requirement {
  id: string;
  scheme_id: string;
  scheme_name: string;
  label: string;
  doc_type?: string | null;
  rule_reference: string;
  source_url: string;
  rule_version: string;
  status: RequirementStatus;
  evidence: string;
  blocker?: string | null;
  is_mandatory: boolean;
  is_correctable_gap: boolean;
}

export interface ActionItem {
  id: string;
  label: string;
  label_ta: string;
  label_tanglish?: string;
  label_te?: string;
  label_hi?: string;
  action_type: string;
  document_id?: string | null;
  prerequisites: string[];
  affected_schemes: string[];
  satisfies_request_count: number;
  cost: number;
  justification: string;
  office_channel: string;
}

export interface GraphNode {
  id: string;
  kind: "scheme" | "requirement" | "document" | "action";
  label: string;
  status: string;
  x: number;
  y: number;
  meta: Record<string, unknown>;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  relation: "REQUIRES_AND" | "REQUIRES_OR" | "SATISFIED_BY" | "PREREQUISITE";
  active: boolean;
  satisfied: boolean;
}

export interface ResolutionPlan {
  ordered_actions: ActionItem[];
  unresolved_blockers: string[];
  objective_value: number;
  missing_request_count: number;
  distinct_action_count: number;
  duplicate_requests_eliminated: number;
  evidence_references: string[];
  state_version: number;
  optimality_verified: boolean;
  solver_timed_out: boolean;
  solver_time_ms: number;
  readiness_percent: number;
  readiness_blocked: boolean;
  readiness_disclaimer: string;
  visit_disclaimer: string;
  graph_nodes: GraphNode[];
  graph_edges: GraphEdge[];
}

export interface RejectionDiagnosis {
  notice_id: string;
  detected_reason_code: string;
  plain_explanation_en: string;
  plain_explanation_ta: string;
  plain_explanation_tanglish: string;
  plain_explanation_te?: string;
  plain_explanation_hi?: string;
  mapped_requirement_ids: string[];
  escalated_to_official: boolean;
  escalation_guidance?: string | null;
  cross_document_conflicts: string[];
  appeal_draft_en: string;
  appeal_draft_ta: string;
  untrusted_data_sanitized: boolean;
}

export interface ClarificationOption {
  label: string;
  label_ta?: string;
  label_tanglish?: string;
  label_te?: string;
  label_hi?: string;
  value: unknown;
  unit?: string;
}

export interface ClarificationPrompt {
  id: string;
  fact_key: string;
  question_en: string;
  question_ta: string;
  question_tanglish: string;
  question_te?: string;
  question_hi?: string;
  reason: string;
  options: ClarificationOption[];
}

export interface SchemeEvaluationSummary {
  scheme_id: string;
  scheme_name: string;
  scheme_name_ta: string;
  scheme_name_tanglish?: string;
  scheme_name_te?: string;
  scheme_name_hi?: string;
  source_url: string;
  rule_version: string;
  review_date: string;
  is_synthetic_benchmark: boolean;
  overall_status: RequirementStatus;
  satisfied_count: number;
  missing_count: number;
  unsatisfied_count: number;
  uncertain_count: number;
  requirements: Requirement[];
}

export interface WorkflowSession {
  session_id: string;
  citizen_masked_id: string;
  language: LanguageMode;
  stage: "Understand" | "Clarify" | "Verify" | "Resolve" | "Confirm" | "Export";
  state_version: number;
  consent_granted: boolean;
  consent_plan_version?: number | null;
  confirmed_export_ready: boolean;
  active_mode: ActiveMode;
  facts: Record<string, CitizenFact>;
  available_documents: string[];
  unobtainable_documents: string[];
  pending_clarifications: ClarificationPrompt[];
  rejection_diagnosis?: RejectionDiagnosis | null;
  scheme_summaries: SchemeEvaluationSummary[];
  resolution_plan: ResolutionPlan;
  assistant_reply_en: string;
  assistant_reply_ta: string;
  assistant_reply_tanglish: string;
  assistant_reply_te?: string;
  assistant_reply_hi?: string;
  transcript_history: Array<Record<string, unknown>>;
  llm_mode: string;
  asr_mode: string;
  simulated_submission_note: string;
}

export interface SyntheticNoticeFixture {
  id: string;
  title: string;
  title_ta: string;
  issuer: string;
  citizen_masked_id: string;
  raw_text: string;
  reason_code: string;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(path, options);
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.detail) detail = body.detail;
    } catch {
      // ignore parse errors
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export const api = {
  createSession: (mode: ActiveMode = "tamil_nadu", language: LanguageMode = "en") =>
    request<WorkflowSession>(`/api/sessions?mode=${mode}&language=${language}`, { method: "POST" }),

  getSession: (id: string) => request<WorkflowSession>(`/api/sessions/${id}`),

  deleteSession: (id: string) =>
    request<{ deleted: boolean }>(`/api/sessions/${id}`, { method: "DELETE" }),

  listNotices: () => request<{ notices: SyntheticNoticeFixture[] }>("/api/notices"),

  sendVoice: (
    id: string,
    body: {
      text: string;
      language: LanguageMode;
      asr_confidence?: number;
      noise_level_db?: number;
      source?: "web_speech" | "wispr_flow" | "text_fallback" | "tap_preset";
    }
  ) =>
    request<WorkflowSession>(`/api/sessions/${id}/voice`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),

  clarifyFact: (
    id: string,
    body: { fact_key: string; value: unknown; unit?: string; expected_state_version?: number }
  ) =>
    request<WorkflowSession>(`/api/sessions/${id}/clarify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),

  submitNoticePreset: (id: string, preset_id: string, grant_consent = true) =>
    request<WorkflowSession>(`/api/sessions/${id}/notice`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ preset_id, grant_consent }),
    }),

  uploadNoticeFile: (id: string, file: File, grant_consent = true) => {
    const fd = new FormData();
    fd.append("file", file);
    return request<WorkflowSession>(`/api/sessions/${id}/notice/upload?grant_consent=${grant_consent}`, {
      method: "POST",
      body: fd,
    });
  },

  updateDocument: (
    id: string,
    body: { document_id: string; available: boolean; obtainable?: boolean; expected_state_version?: number }
  ) =>
    request<WorkflowSession>(`/api/sessions/${id}/documents`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),

  confirmPlan: (id: string, expected_state_version: number) =>
    request<WorkflowSession>(`/api/sessions/${id}/confirm`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        confirm: true,
        spoken_confirmation_text: "Yes, everything looks right. Please prepare my packet.",
        expected_state_version,
      }),
    }),
};
