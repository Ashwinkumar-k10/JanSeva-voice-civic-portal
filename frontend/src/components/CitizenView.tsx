import { FormEvent, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Mic,
  MicOff,
  Printer,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
} from "lucide-react";
import { SpeechBundle } from "../hooks/useVoiceEngine";
import { LanguageMode, SyntheticNoticeFixture, WorkflowSession } from "../types/api";
import {
  COPY,
  getActionSlipControls,
  getAltExamples,
  getDynamicFollowUps,
  getInteractiveUiCopy,
  getRetryPhrase,
  getSchemeCardPrompt,
  getSiteBrandCopy,
  pickActionLabel,
  pickLocalizedQuestion,
  pickOptionLabel,
  pickReply,
  pickSchemeName,
  pickSpeechBundle,
  translateBlocker,
  translateConflict,
  translateEscalation,
  translateOfficeChannel,
} from "../utils/i18n";
import { DependencyGraph } from "./DependencyGraph";

interface CitizenViewProps {
  session: WorkflowSession;
  notices: SyntheticNoticeFixture[];
  language: LanguageMode;
  loading: boolean;
  voice: {
    isListening: boolean;
    isSpeaking: boolean;
    interimText: string;
    asrError: string | null;
    micBars: number[];
    noiseSuppressionOn: boolean;
    setNoiseSuppressionOn: (v: boolean) => void;
    speechSupported: boolean;
    ttsSupported: boolean;
    startListening: () => void;
    stopListening: () => void;
    speakSmart: (bundle: SpeechBundle | string, overrideLang?: LanguageMode) => void;
    stopSpeaking: () => void;
  };
  onSubmitUtterance: (
    text: string,
    opts?: { confidence?: number; noiseDb?: number; source?: "web_speech" | "wispr_flow" | "text_fallback" | "tap_preset" }
  ) => Promise<void>;
  onClarify: (factKey: string, value: unknown, unit?: string) => Promise<void>;
  onSelectPresetNotice: (presetId: string, consent: boolean) => Promise<void>;
  onUploadNoticeFile: (file: File, consent: boolean) => Promise<void>;
  onToggleDocument: (docId: string, available: boolean) => Promise<void>;
  onConfirmPlan: () => Promise<void>;
}

export function CitizenView({
  session,
  notices,
  language,
  loading,
  voice,
  onSubmitUtterance,
  onClarify,
  onSelectPresetNotice,
  onUploadNoticeFile,
  onToggleDocument,
  onConfirmPlan,
}: CitizenViewProps) {
  const [draftText, setDraftText] = useState("");
  const [consentChecked, setConsentChecked] = useState(true);
  const [showVisualMap, setShowVisualMap] = useState(false);
  const [selectedNoticeId, setSelectedNoticeId] = useState("");
  const [copiedAppeal, setCopiedAppeal] = useState(false);
  const [questionBatch, setQuestionBatch] = useState<0 | 1>(0);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [session.transcript_history.length]);

  useEffect(() => {
    if (!selectedNoticeId && notices.length > 0) {
      setSelectedNoticeId(notices[0].id);
    }
  }, [notices, selectedNoticeId]);

  const copy = COPY[language];
  const brand = getSiteBrandCopy(language);
  const slip = getActionSlipControls(language);
  const uiCopy = getInteractiveUiCopy(language);
  const reply = pickReply(session, language);
  const plan = session.resolution_plan;
  const diag = session.rejection_diagnosis;

  // Keep Step 2 / Step 3 & live counts hidden until citizen actually provides input or notice
  const hasCitizenInput =
    session.transcript_history.length > 0 ||
    session.rejection_diagnosis !== null ||
    session.available_documents.length > 1 ||
    Boolean(session.facts.annual_income_inr) ||
    Boolean(session.facts.land_holding_acres);

  const lastCitizenTurn = [...session.transcript_history]
    .reverse()
    .find((t) => t.role === "citizen");
  const visibleQuestions = questionBatch === 0 ? copy.examples : getAltExamples(language);
  const followUpQuestions = hasCitizenInput
    ? getDynamicFollowUps(session, language, String(lastCitizenTurn?.text || ""))
    : [];

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (plan.readiness_percent / 100) * circumference;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!draftText.trim() || loading) return;
    const msg = draftText.trim();
    setDraftText("");
    await onSubmitUtterance(msg, { confidence: 0.95, noiseDb: 30, source: "text_fallback" });
  };

  const schemeNameLookup = new Map<string, string>();
  session.scheme_summaries.forEach((s) => {
    schemeNameLookup.set(s.scheme_name, pickSchemeName(s, language));
  });

  return (
    <div className="space-y-6">
      {/* SECTION 1: Hero & Voice Intake */}
      <section
        id="voice-assistant"
        className="scroll-mt-28 rounded-3xl border border-[#DFDBD0] bg-white p-5 shadow-sm sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF4FF] px-3 py-1 text-xs font-bold text-[#0041CA]">
              {copy.step1Label}
            </span>
            <span className="hidden rounded-full bg-[#F3F4F6] px-2.5 py-1 text-[11px] font-semibold text-[#374151] lg:inline-flex">
              {brand.heroBadge1}
            </span>
            <span className="hidden rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold text-[#047857] sm:inline-flex">
              {brand.heroBadge2}
            </span>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#4B5563]">
            <input
              type="checkbox"
              checked={voice.noiseSuppressionOn}
              onChange={(e) => voice.setNoiseSuppressionOn(e.target.checked)}
              className="h-4 w-4 rounded accent-[#0041CA]"
            />
            {copy.noiseReduction}
          </label>
        </div>

        <div className="mx-auto mt-5 max-w-2xl text-center">
          <h2 className="text-xl font-extrabold tracking-tight text-[#111827] sm:text-2xl">
            {copy.heroTitle}
          </h2>
          <p className="mt-1.5 text-sm text-[#4B5563]">{copy.heroHint}</p>

          {/* Giant Accessible Mic Button */}
          <div className="my-6 flex flex-col items-center">
            <div className="relative flex items-center justify-center">
              {voice.isListening && (
                <span className="mic-ring absolute h-28 w-28 rounded-full bg-[#0041CA]/25" />
              )}
              <button
                type="button"
                onClick={voice.isListening ? voice.stopListening : voice.startListening}
                aria-pressed={voice.isListening}
                aria-label={voice.isListening ? copy.listening : copy.tapToSpeak}
                className={`relative z-10 flex h-24 w-24 items-center justify-center rounded-full shadow-lg transition active:scale-95 ${
                  voice.isListening
                    ? "bg-[#B42318] text-white ring-4 ring-[#B42318]/25"
                    : "bg-[#0041CA] text-white hover:bg-[#0034A3]"
                }`}
              >
                {voice.isListening ? <MicOff className="h-10 w-10" /> : <Mic className="h-10 w-10" />}
              </button>
            </div>

            <span className="mt-3 text-sm font-extrabold text-[#111827]">
              {voice.isListening ? copy.listening : copy.tapToSpeak}
            </span>

            {/* Live Waveform Bars */}
            <div className="mt-3 flex h-8 items-end justify-center gap-1.5" aria-hidden="true">
              {voice.micBars.map((h, idx) => (
                <span
                  key={idx}
                  style={{ height: `${voice.isListening ? h : 20}%` }}
                  className={`w-1.5 rounded-full transition-all duration-100 ${
                    voice.isListening ? "bg-[#0041CA]" : "bg-[#D5D0C3]"
                  }`}
                />
              ))}
            </div>

            {voice.interimText && (
              <div
                aria-live="polite"
                className="mt-3 w-full rounded-2xl border border-[#0041CA]/25 bg-[#EFF4FF] px-4 py-2.5 text-sm font-semibold text-[#111827]"
              >
                “{voice.interimText}”
              </div>
            )}

            {voice.asrError && (
              <div
                role="alert"
                className="mt-3 flex w-full items-center gap-2 rounded-xl border border-[#B45309]/30 bg-[#FFFBEB] px-3.5 py-2.5 text-left text-xs font-semibold text-[#92400E]"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#B45309]" />
                <span>{voice.asrError}</span>
              </div>
            )}
          </div>

          {/* ChatGPT-style Scrollable Conversation Box */}
          {session.transcript_history.length > 0 && (
            <div
              aria-label="Conversation history"
              className="max-h-[320px] space-y-3 overflow-y-auto rounded-2xl border border-[#E4E0D5] bg-[#FAF9F6] p-4"
            >
              {session.transcript_history.map((turn, idx) => {
                const isCitizen = turn.role === "citizen";
                const msgText = isCitizen
                  ? String(turn.text || "")
                  : String(
                      (language === "ta"
                        ? turn.reply_ta
                        : language === "tanglish"
                          ? turn.reply_tanglish
                          : language === "te"
                            ? turn.reply_te
                            : language === "hi"
                              ? turn.reply_hi
                              : turn.reply_en) ||
                        turn.reply_en ||
                        turn.text ||
                        ""
                    );
                if (!msgText) return null;
                return (
                  <div
                    key={idx}
                    className={`flex ${isCitizen ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-xs ${
                        isCitizen
                          ? "rounded-br-sm bg-[#0041CA] font-medium text-white"
                          : "rounded-bl-sm border border-[#E4E0D5] bg-white font-semibold text-[#111827]"
                      }`}
                    >
                      <span
                        className={`mb-0.5 block text-[10px] font-extrabold uppercase tracking-wider ${
                          isCitizen ? "text-white/80" : "text-[#0041CA]"
                        }`}
                      >
                        {isCitizen ? copy.youSaidLabel : "JanSeva"}
                      </span>
                      {msgText}
                    </div>
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>
          )}

          {/* Follow-up Prompts Above Chat Input */}
          {followUpQuestions.length > 0 && (
            <div className="no-print flex flex-wrap items-center gap-2">
              {followUpQuestions.map((fq, idx) => (
                <button
                  key={`top-fq-${idx}`}
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    void onSubmitUtterance(fq.text, {
                      confidence: 0.94,
                      noiseDb: 30,
                      source: "tap_preset",
                    })
                  }
                  className="rounded-xl border border-[#D4CFC2] bg-[#FAF9F6] px-3 py-1.5 text-left text-xs font-semibold text-[#111827] transition hover:border-[#0041CA] hover:bg-[#EFF4FF]"
                >
                  <span className="font-bold text-[#0041CA]">{fq.tag}:</span> “{fq.text}”
                </button>
              ))}
            </div>
          )}

          {/* Text / Wispr Flow Input */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              placeholder={copy.inputPlaceholder}
              className="min-h-[48px] flex-1 rounded-xl border border-[#D4CFC2] bg-[#FAF9F6] px-4 text-sm font-medium text-[#111827] placeholder:text-[#6B7280]"
            />
            <button
              type="submit"
              disabled={loading || !draftText.trim()}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#111827] px-5 text-sm font-bold text-white transition hover:bg-[#1F2937] disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
              {copy.askBtn}
            </button>
          </form>
        </div>

        {/* Varied Quick Questions + Multi-Notice Diagnostic */}
        <div className="mt-6 border-t border-[#ECE9DF] pt-5">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">
              {copy.examplesLabel}
            </p>
            <button
              type="button"
              onClick={() => setQuestionBatch((b) => (b === 0 ? 1 : 0))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4CFC2] bg-white px-2.5 py-1 text-[11px] font-bold text-[#0041CA] transition hover:border-[#0041CA] hover:bg-[#EFF4FF]"
            >
              <RefreshCw className="h-3 w-3" />
              <span>{uiCopy.shuffleBtn}</span>
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {visibleQuestions.map((ex, i) => (
              <button
                key={`${questionBatch}-${i}`}
                type="button"
                disabled={loading}
                onClick={() =>
                  void onSubmitUtterance(ex.text, {
                    confidence: ex.confidence ?? 0.94,
                    noiseDb: ex.noiseDb ?? 32,
                    source: "tap_preset",
                  })
                }
                className="flex flex-col rounded-2xl border border-[#E4E0D5] bg-[#FAF9F6] p-3 text-left transition hover:border-[#0041CA] hover:bg-[#EFF4FF]/50"
              >
                <span className="text-[11px] font-extrabold text-[#0041CA]">{ex.tag}</span>
                <span className="mt-1 line-clamp-2 text-xs font-medium text-[#1F2937]">
                  “{ex.text}”
                </span>
              </button>
            ))}
          </div>

          <div
            id="notice-check"
            className="scroll-mt-28 mt-4 flex flex-col justify-between gap-3 rounded-2xl border border-[#E4E0D5] bg-[#FAF9F6] p-4 sm:flex-row sm:items-center"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#111827]">
                <FileText className="h-4 w-4 text-[#0041CA]" />
                <span>{copy.noticeTitle}</span>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] font-medium text-[#4B5563]">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-[#0041CA]"
                />
                <span>{copy.noticeConsent}</span>
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {notices.length > 0 && (
                <>
                  <select
                    aria-label={copy.noticeTitle}
                    value={selectedNoticeId || notices[0].id}
                    onChange={(e) => setSelectedNoticeId(e.target.value)}
                    className="min-h-[40px] w-full rounded-xl border border-[#D4CFC2] bg-white px-2.5 text-xs font-semibold text-[#111827] sm:w-auto sm:max-w-[230px]"
                  >
                    {notices.map((n) => (
                      <option key={n.id} value={n.id}>
                        {language === "ta" ? n.title_ta : n.title}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={loading || !consentChecked}
                    onClick={() =>
                      void onSelectPresetNotice(selectedNoticeId || notices[0].id, consentChecked)
                    }
                    className="min-h-[40px] rounded-xl bg-[#0041CA] px-3.5 text-xs font-bold text-white transition hover:bg-[#0034A3] disabled:opacity-40"
                  >
                    {copy.noticeBtn}
                  </button>
                </>
              )}
              <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#D4CFC2] bg-white px-3 text-xs font-bold text-[#111827] hover:border-[#0041CA]">
                <Upload className="h-3.5 w-3.5" />
                <span>{copy.uploadBtn}</span>
                <input
                  type="file"
                  accept=".pdf,.txt,.png,.jpg,.jpeg,.webp"
                  disabled={loading || !consentChecked}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void onUploadNoticeFile(f, consentChecked);
                    e.target.value = "";
                  }}
                  className="sr-only"
                />
              </label>
            </div>
          </div>
        </div>
      </section>

      {/* SECTIONS 2 & 3: Revealed ONLY after citizen submits an utterance, document, or notice */}
      <div id="action-plan" className="scroll-mt-28 space-y-6">
        {hasCitizenInput && (
          <>
            {/* STEP 2: JanSeva's Clear Answer & Disambiguation */}
            <section
              id="diagnosis-results"
              className="rounded-3xl border border-[#DFDBD0] bg-white p-5 shadow-sm sm:p-7"
            >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#047857]">
            {copy.step2Label}
          </span>
          {voice.ttsSupported && (
            <button
              type="button"
              onClick={() =>
                voice.isSpeaking
                  ? voice.stopSpeaking()
                  : voice.speakSmart(pickSpeechBundle(session), language)
              }
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#D8D3C6] bg-[#FAF9F6] px-3.5 text-xs font-bold text-[#111827] hover:bg-[#EFECE4]"
            >
              {voice.isSpeaking ? (
                <>
                  <VolumeX className="h-4 w-4 text-[#B42318]" />
                  {copy.stopAudioBtn}
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4 text-[#0041CA]" />
                  {copy.listenBtn}
                </>
              )}
            </button>
          )}
        </div>

        <div className="mt-4 space-y-3">
          <div className="rounded-2xl border border-[#E4E0D5] bg-[#FAF9F6] p-4">
            <p className="text-base font-bold leading-relaxed text-[#111827]">{reply}</p>
          </div>

          {!diag &&
            session.transcript_history.some(
              (t) =>
                t.intent === "rejection_recovery" ||
                /subsidy|reject|form|notice|patta|mismatch|pending|blocked/i.test(String(t.text || ""))
            ) && (
              <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#0041CA]/30 bg-[#EFF4FF] px-4 py-3">
                <div className="text-xs font-bold text-[#1E3A8A]">
                  {language === "hi"
                    ? "अगला कदम: नीचे Notice Check में अपना अस्वीकृति नोटिस चुनें या अपलोड करें।"
                    : language === "ta"
                      ? "அடுத்த படி: கீழே உள்ள Notice Check பகுதியில் உங்கள் அறிவிப்பைச் சரிபார்க்கவும்."
                      : "Next Step: Load or upload your rejection notice in Notice Check to diagnose the exact block."}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    document
                      .getElementById("notice-check")
                      ?.scrollIntoView({ behavior: "smooth", block: "center" })
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#0041CA] px-3.5 text-xs font-bold text-white transition hover:bg-[#0034A3]"
                >
                  <span>
                    {language === "hi"
                      ? "Notice Check पर जाएं"
                      : language === "ta"
                        ? "Notice Check செல்லவும்"
                        : "Go to Notice Check"}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

          {session.pending_clarifications.length > 0 && (
            <div className="rounded-2xl border-2 border-[#B45309]/35 bg-[#FFFBEB] p-4">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#B45309]">
                {copy.clarifyHeader}
              </div>
              {session.pending_clarifications.map((clar) => (
                <div key={clar.id} className="mt-2.5 space-y-2.5">
                  <p className="text-sm font-bold text-[#111827]">
                    {pickLocalizedQuestion(clar, language)}
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {clar.options.map((opt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        disabled={loading}
                        onClick={() => {
                          if (clar.fact_key === "asr_retry") {
                            const phrase = getRetryPhrase(opt.value, language);
                            void onSubmitUtterance(phrase, {
                              confidence: 0.95,
                              noiseDb: 30,
                              source: "tap_preset",
                            });
                          } else {
                            void onClarify(clar.fact_key, opt.value, opt.unit);
                          }
                        }}
                        className="flex min-h-[46px] items-center justify-between rounded-xl border border-[#B45309]/30 bg-white px-4 py-2 text-left text-xs font-bold text-[#111827] shadow-sm hover:border-[#0041CA] hover:bg-[#EFF4FF]"
                      >
                        <span>{pickOptionLabel(opt, language)}</span>
                        <ArrowRight className="h-4 w-4 text-[#0041CA]" />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {diag && (
            <div
              className={`rounded-2xl border p-4 ${
                diag.escalated_to_official
                  ? "border-[#B42318]/35 bg-[#FEF2F2]"
                  : "border-[#0041CA]/30 bg-[#EFF4FF]/40"
              }`}
            >
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#111827]">
                {copy.rejectionResultHeader}
              </div>
              <p className="mt-1.5 text-sm font-semibold text-[#111827]">
                {language === "ta"
                  ? diag.plain_explanation_ta
                  : language === "te"
                    ? diag.plain_explanation_te || diag.plain_explanation_en
                    : language === "hi"
                      ? diag.plain_explanation_hi || diag.plain_explanation_en
                      : language === "tanglish"
                        ? diag.plain_explanation_tanglish
                        : diag.plain_explanation_en}
              </p>
              {diag.cross_document_conflicts.length > 0 && (
                <p className="mt-2 rounded-xl bg-white/90 px-3 py-2 text-xs font-bold text-[#B45309]">
                  ⚠️ {translateConflict(diag.cross_document_conflicts[0], language)}
                </p>
              )}
              {diag.escalation_guidance && (
                <p className="mt-2 text-xs font-bold text-[#B42318]">
                  {translateEscalation(diag.escalation_guidance, language)}
                </p>
              )}
              {(diag.appeal_draft_en || diag.appeal_draft_ta) && (
                <div className="mt-3 rounded-xl border border-[#DFDBD0] bg-white p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold text-[#374151]">
                      {slip.appealDraftTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const txt =
                          language === "ta" || language === "tanglish"
                            ? diag.appeal_draft_ta || diag.appeal_draft_en
                            : diag.appeal_draft_en;
                        void navigator.clipboard?.writeText(txt).then(() => {
                          setCopiedAppeal(true);
                          setTimeout(() => setCopiedAppeal(false), 2200);
                        });
                      }}
                      className="no-print inline-flex items-center gap-1 rounded-lg border border-[#D4CFC2] bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-bold text-[#111827] hover:border-[#0041CA]"
                    >
                      <Copy className="h-3 w-3 text-[#0041CA]" />
                      <span>{copiedAppeal ? slip.copiedAppealBtn : slip.copyAppealBtn}</span>
                    </button>
                  </div>
                  <pre className="mt-2 whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#1F2937]">
                    {language === "ta" || language === "tanglish"
                      ? diag.appeal_draft_ta || diag.appeal_draft_en
                      : diag.appeal_draft_en}
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* Contextual follow-up questions are displayed inline inside the Section 1 chat box */}
        </div>
      </section>

      {/* SECTION 3: Simple Scheme Status, Consolidated Steps & Visual Map */}
      <section className="rounded-3xl border border-[#DFDBD0] bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#111827] px-3 py-1 text-xs font-bold text-white">
            {copy.step3Label}
          </span>
        </div>

        <div className="mt-5 grid min-w-0 gap-6 lg:grid-cols-12">
          <div className="min-w-0 space-y-4 lg:col-span-8">
            <div className="rounded-2xl border border-[#047857]/25 bg-[#ECFDF5] px-4 py-3 text-sm font-bold text-[#065F46]">
              {plan.ordered_actions.length === 0 && !plan.readiness_blocked
                ? copy.allReadyBanner
                : plan.ordered_actions.length === 0
                  ? copy.docsCheckedBanner
                  : copy.savingsBanner(plan.missing_request_count, plan.distinct_action_count)}
            </div>

            <div className="space-y-3">
              {plan.ordered_actions.map((act, idx) => (
                <div
                  key={act.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E4E0D5] bg-[#FAF9F6] p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0041CA]">
                      {copy.stepWord} {idx + 1} • {translateOfficeChannel(act.office_channel, language)}
                    </span>
                    <h3 className="mt-0.5 text-base font-extrabold text-[#111827]">
                      {pickActionLabel(act, language)}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-[#4B5563]">
                      {copy.unlocksWord}{" "}
                      <strong>
                        {act.affected_schemes
                          .map((name) => schemeNameLookup.get(name) || name)
                          .join(", ")}
                      </strong>
                    </p>
                  </div>
                  {act.document_id && (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => void onToggleDocument(act.document_id!, true)}
                      className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0041CA] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#0034A3]"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {copy.gotThisBtn}
                    </button>
                  )}
                </div>
              ))}
            </div>

            {plan.unresolved_blockers.length > 0 && (
              <div className="rounded-2xl border border-[#B45309]/30 bg-[#FFFBEB] p-4 text-xs font-semibold text-[#92400E]">
                <strong>{copy.stillNeeded}</strong>{" "}
                {translateBlocker(plan.unresolved_blockers[0], session.scheme_summaries, language)}
              </div>
            )}

            {/* Simple Scheme Status Cards */}
            <div className="grid gap-2.5 pt-2 sm:grid-cols-3">
              {session.scheme_summaries.map((s) => {
                const ready = s.overall_status === "SATISFIED";
                const blocked = s.overall_status === "UNSATISFIED";
                return (
                  <div
                    key={s.scheme_id}
                    className="rounded-2xl border border-[#E4E0D5] bg-[#FAF9F6] p-3.5"
                  >
                    <div className="text-xs font-extrabold text-[#111827]">
                      {pickSchemeName(s, language)}
                    </div>
                    <div className="mt-2">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          ready
                            ? "bg-[#ECFDF5] text-[#047857]"
                            : blocked
                              ? "bg-[#FEF2F2] text-[#B42318]"
                              : "bg-[#FEF3C7] text-[#B45309]"
                        }`}
                      >
                        {ready
                          ? copy.readyToApply
                          : blocked
                            ? copy.blockedLabel
                            : copy.itemsNeeded(s.missing_count + s.uncertain_count)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Checklist Progress Ring & Download */}
          <div className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#E4E0D5] bg-[#FAF9F6] p-5 lg:col-span-4">
            <div className="flex flex-col items-center text-center">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#4B5563]">
                {copy.checklistProgress}
              </span>
              <div className="relative my-4 flex items-center justify-center">
                <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96">
                  <circle cx="48" cy="48" r={radius} fill="none" stroke="#E4E0D5" strokeWidth="10" />
                  <circle
                    cx="48"
                    cy="48"
                    r={radius}
                    fill="none"
                    stroke={plan.readiness_blocked ? "#0041CA" : "#047857"}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <span className="absolute text-xl font-extrabold text-[#111827]">
                  {plan.readiness_percent}%
                </span>
              </div>
              <p className="text-[11px] font-medium text-[#4B5563]">
                {copy.completenessDisclaimer}
              </p>
            </div>

            <div className="no-print mt-5 space-y-2.5">
              <button
                type="button"
                disabled={loading || plan.readiness_blocked || session.confirmed_export_ready}
                onClick={() => void onConfirmPlan()}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#047857] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#065F46] disabled:cursor-not-allowed disabled:bg-[#D1D5DB] disabled:text-[#4B5563]"
              >
                <ShieldCheck className="h-4 w-4" />
                {plan.readiness_blocked
                  ? copy.completeStepsFirst
                  : session.confirmed_export_ready
                    ? copy.confirmedReady
                    : copy.confirmBtn}
              </button>

              <a
                href={
                  session.confirmed_export_ready
                    ? `/api/sessions/${session.session_id}/export/pdf`
                    : undefined
                }
                download={`janseva-slip-${session.session_id}-v${session.state_version}.pdf`}
                aria-disabled={!session.confirmed_export_ready}
                className={`flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border px-4 text-xs font-bold transition ${
                  session.confirmed_export_ready
                    ? "border-[#111827] bg-[#111827] text-white hover:bg-[#1F2937]"
                    : "pointer-events-none border-[#DFDBD0] bg-white text-[#9CA3AF]"
                }`}
              >
                <Download className="h-4 w-4" />
                {slip.downloadPdfBtn}
              </a>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#DFDBD0] bg-white px-3 text-[11px] font-bold text-[#111827] transition hover:border-[#0041CA]"
                >
                  <Printer className="h-3.5 w-3.5 text-[#0041CA]" />
                  <span>{slip.printSheetBtn}</span>
                </button>
                <a
                  href={
                    session.confirmed_export_ready
                      ? `/api/sessions/${session.session_id}/export`
                      : undefined
                  }
                  download={`janseva-packet-${session.session_id}-v${session.state_version}.json`}
                  aria-disabled={!session.confirmed_export_ready}
                  className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-3 text-[11px] font-bold transition ${
                    session.confirmed_export_ready
                      ? "border-[#DFDBD0] bg-white text-[#111827] hover:border-[#0041CA]"
                      : "pointer-events-none border-[#ECE9DF] bg-[#FAF9F6] text-[#9CA3AF]"
                  }`}
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{slip.downloadJsonBtn}</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Optional Collapsible Visual Dependency Map */}
        <div className="mt-6 border-t border-[#ECE9DF] pt-4">
          <button
            type="button"
            onClick={() => setShowVisualMap((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0041CA] hover:underline"
          >
            <span>{copy.howItConnectsToggle}</span>
            {showVisualMap ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {showVisualMap && (
            <div className="mt-4 min-w-0 space-y-4">
              <DependencyGraph
                nodes={plan.graph_nodes}
                edges={plan.graph_edges}
                language={language}
                schemeSummaries={session.scheme_summaries}
                actions={plan.ordered_actions}
                onToggleDocument={(docId) =>
                  void onToggleDocument(docId, !session.available_documents.includes(docId))
                }
              />
            </div>
          )}
        </div>
      </section>
          </>
        )}
      </div>

      {/* SECTION 4: Official Welfare Schemes & Interactive Eligibility Directory */}
      <section
        id="schemes-directory"
        className="scroll-mt-28 rounded-3xl border border-[#DFDBD0] bg-white p-5 shadow-sm sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#111827]">{copy.officialSourcesTitle}</h2>
            <p className="mt-0.5 text-xs font-medium text-[#4B5563]">{uiCopy.schemesDirectorySub}</p>
          </div>
          <span className="rounded-full bg-[#ECFDF5] px-3 py-1 text-[11px] font-bold text-[#047857]">
            {brand.heroBadge3}
          </span>
        </div>

        <div className="mt-4 grid min-w-0 gap-3 sm:grid-cols-3">
          {session.scheme_summaries.map((s) => {
            const ready = s.overall_status === "SATISFIED";
            const blocked = s.overall_status === "UNSATISFIED";
            return (
              <div
                key={s.scheme_id}
                className="flex w-full min-w-0 flex-col justify-between gap-3 rounded-2xl border border-[#E4E0D5] bg-[#FAF9F6] p-4 transition hover:border-[#0041CA] hover:bg-[#EFF4FF]/35"
              >
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    const prompt = getSchemeCardPrompt(s.scheme_id, language);
                    void onSubmitUtterance(prompt, {
                      confidence: 0.95,
                      noiseDb: 28,
                      source: "tap_preset",
                    }).then(() => {
                      document
                        .getElementById("action-plan")
                        ?.scrollIntoView({ behavior: "smooth", block: "start" });
                    });
                  }}
                  className="group flex w-full flex-col items-start gap-2 text-left"
                >
                  <div className="flex w-full items-start justify-between gap-2">
                    <span className="min-w-0 flex-1 break-words text-sm font-extrabold text-[#111827] group-hover:text-[#0041CA]">
                      {pickSchemeName(s, language)}
                    </span>
                    <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-[#0041CA] transition group-hover:translate-x-0.5" />
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      !hasCitizenInput
                        ? "bg-[#EFF4FF] text-[#0041CA]"
                        : ready
                          ? "bg-[#ECFDF5] text-[#047857]"
                          : blocked
                            ? "bg-[#FEF2F2] text-[#B42318]"
                            : "bg-[#FEF3C7] text-[#B45309]"
                    }`}
                  >
                    {!hasCitizenInput
                      ? uiCopy.schemeCheckCta
                      : ready
                        ? copy.readyToApply
                        : blocked
                          ? copy.blockedLabel
                          : copy.itemsNeeded(s.missing_count + s.uncertain_count)}
                  </span>
                </button>

                <div className="flex items-center justify-between gap-2 border-t border-[#ECE9DF] pt-2.5">
                  <span className="truncate font-mono text-[10px] font-semibold text-[#6B7280]">
                    v{s.rule_version}
                  </span>
                  <a
                    href={s.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0041CA] hover:underline"
                  >
                    <span>{uiCopy.officialSiteLink}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
