import { useCallback, useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import { CitizenView } from "./components/CitizenView";
import { SiteFooter } from "./components/SiteFooter";
import { TopBar } from "./components/TopBar";
import { useVoiceEngine } from "./hooks/useVoiceEngine";
import {
  ActiveMode,
  api,
  LanguageMode,
  SyntheticNoticeFixture,
  WorkflowSession,
} from "./types/api";
import { pickSpeechBundle } from "./utils/i18n";

export default function App() {
  const [session, setSession] = useState<WorkflowSession | null>(null);
  const [notices, setNotices] = useState<SyntheticNoticeFixture[]>([]);
  const [language, setLanguage] = useState<LanguageMode>("en");
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const bootSession = useCallback(async (mode: ActiveMode = "tamil_nadu", lang: LanguageMode = "en") => {
    setLoading(true);
    setErrorBanner(null);
    try {
      const [sess, noticeResp] = await Promise.all([
        api.createSession(mode, lang),
        api.listNotices(),
      ]);
      setSession(sess);
      setNotices(noticeResp.notices);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Failed to initialize JanSeva session.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void bootSession();
  }, [bootSession]);

  const handleVoiceUtterance = useCallback(
    async (
      text: string,
      opts?: { confidence?: number; noiseDb?: number; source?: "web_speech" | "wispr_flow" | "text_fallback" | "tap_preset" }
    ) => {
      if (!session) return;
      setLoading(true);
      setErrorBanner(null);
      try {
        const updated = await api.sendVoice(session.session_id, {
          text,
          language,
          asr_confidence: opts?.confidence ?? 0.92,
          noise_level_db: opts?.noiseDb ?? 35,
          source: opts?.source ?? "web_speech",
        });
        setSession(updated);
        void voice.speakSmart(pickSpeechBundle(updated), language);
      } catch (err) {
        setErrorBanner(err instanceof Error ? err.message : "Voice turn failed.");
      } finally {
        setLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [session, language]
  );

  const voice = useVoiceEngine(language, (transcript, conf) => {
    void handleVoiceUtterance(transcript, { confidence: conf, noiseDb: 34, source: "web_speech" });
  });

  const handleLanguageChange = (newLang: LanguageMode) => {
    setLanguage(newLang);
    if (session) {
      void voice.speakSmart(pickSpeechBundle(session), newLang);
    }
  };

  const handleClarify = async (factKey: string, value: unknown, unit?: string) => {
    if (!session) return;
    setLoading(true);
    setErrorBanner(null);
    try {
      const updated = await api.clarifyFact(session.session_id, {
        fact_key: factKey,
        value,
        unit,
        expected_state_version: session.state_version,
      });
      setSession(updated);
      void voice.speakSmart(pickSpeechBundle(updated), language);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Clarification update failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPresetNotice = async (presetId: string, consent: boolean) => {
    if (!session) return;
    setLoading(true);
    setErrorBanner(null);
    try {
      const updated = await api.submitNoticePreset(session.session_id, presetId, consent);
      setSession(updated);
      void voice.speakSmart(pickSpeechBundle(updated), language);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Notice diagnostic failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleUploadNoticeFile = async (file: File, consent: boolean) => {
    if (!session) return;
    setLoading(true);
    setErrorBanner(null);
    try {
      const updated = await api.uploadNoticeFile(session.session_id, file, consent);
      setSession(updated);
      void voice.speakSmart(pickSpeechBundle(updated), language);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Notice upload failed.");
    } finally {
      setLoading(false);
    }
  };

  const recoverSessionAndReplay = async (base: WorkflowSession): Promise<WorkflowSession> => {
    let cur = await api.createSession(base.active_mode, base.language);
    if (base.rejection_diagnosis?.notice_id && base.rejection_diagnosis.notice_id !== "uploaded_notice") {
      try {
        cur = await api.submitNoticePreset(cur.session_id, base.rejection_diagnosis.notice_id, true);
      } catch {
        // Ignore if notice_id was synthetic upload
      }
    }
    for (const d of base.available_documents) {
      if (d !== "identity_proof") {
        cur = await api.updateDocument(cur.session_id, {
          document_id: d,
          available: true,
          obtainable: true,
          expected_state_version: cur.state_version,
        });
      }
    }
    return cur;
  };

  const handleToggleDocument = async (docId: string, available: boolean) => {
    if (!session) return;
    setLoading(true);
    setErrorBanner(null);
    try {
      let updated: WorkflowSession;
      try {
        updated = await api.updateDocument(session.session_id, {
          document_id: docId,
          available,
          obtainable: true,
          expected_state_version: session.state_version,
        });
      } catch (innerErr) {
        const msg = innerErr instanceof Error ? innerErr.message : "";
        if (msg.includes("404") || msg.toLowerCase().includes("not found")) {
          const recovered = await recoverSessionAndReplay(session);
          updated = await api.updateDocument(recovered.session_id, {
            document_id: docId,
            available,
            obtainable: true,
            expected_state_version: recovered.state_version,
          });
        } else if (msg.includes("409") || msg.toLowerCase().includes("stale")) {
          const latest = await api.getSession(session.session_id);
          updated = await api.updateDocument(latest.session_id, {
            document_id: docId,
            available,
            obtainable: true,
            expected_state_version: latest.state_version,
          });
        } else {
          throw innerErr;
        }
      }
      setSession(updated);
      void voice.speakSmart(pickSpeechBundle(updated), language);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Document update failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmPlan = async () => {
    if (!session) return;
    setLoading(true);
    setErrorBanner(null);
    try {
      let updated: WorkflowSession;
      try {
        updated = await api.confirmPlan(session.session_id, session.state_version);
      } catch (innerErr) {
        const msg = innerErr instanceof Error ? innerErr.message : "";
        if (msg.includes("404") || msg.toLowerCase().includes("not found")) {
          const recovered = await recoverSessionAndReplay(session);
          updated = await api.confirmPlan(recovered.session_id, recovered.state_version);
        } else if (msg.includes("409") || msg.toLowerCase().includes("stale")) {
          const latest = await api.getSession(session.session_id);
          updated = await api.confirmPlan(latest.session_id, latest.state_version);
        } else {
          throw innerErr;
        }
      }
      setSession(updated);
      void voice.speakSmart(pickSpeechBundle(updated), language);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Confirmation failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetSession = async () => {
    if (session) {
      await api.deleteSession(session.session_id).catch(() => undefined);
    }
    voice.stopSpeaking();
    await bootSession("tamil_nadu", language);
  };

  if (!session) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F8F7F4] p-6">
        <div className="rounded-3xl border border-[#DFDBD0] bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-bold text-[#111827]">Starting JanSeva Voice Helper...</p>
          {errorBanner && <p className="mt-2 text-xs font-semibold text-[#B42318]">{errorBanner}</p>}
        </div>
      </main>
    );
  }

  return (
    <div id="top" className="flex min-h-screen flex-col bg-[#F8F7F4] text-[#111827]">
      <TopBar
        language={language}
        onLanguageChange={handleLanguageChange}
        onResetSession={() => void handleResetSession()}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {errorBanner && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-2xl border border-[#B42318]/40 bg-[#FEF2F2] px-4 py-3 text-xs font-bold text-[#B42318]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorBanner}</span>
          </div>
        )}

        <CitizenView
          session={session}
          notices={notices}
          language={language}
          loading={loading}
          voice={voice}
          onSubmitUtterance={handleVoiceUtterance}
          onClarify={handleClarify}
          onSelectPresetNotice={handleSelectPresetNotice}
          onUploadNoticeFile={handleUploadNoticeFile}
          onToggleDocument={handleToggleDocument}
          onConfirmPlan={handleConfirmPlan}
        />
      </main>

      <SiteFooter language={language} />
    </div>
  );
}
