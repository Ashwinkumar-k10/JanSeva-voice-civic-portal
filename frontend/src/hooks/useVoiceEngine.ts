import { useCallback, useEffect, useRef, useState } from "react";
import { LanguageMode } from "../types/api";

interface SpeechRecResultItem {
  transcript: string;
  confidence: number;
}

interface SpeechRecResultList extends ArrayLike<SpeechRecResultItem> {
  isFinal?: boolean;
}

interface SpeechRecResultEvent {
  results: ArrayLike<SpeechRecResultList>;
}

interface SpeechRecInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: SpeechRecResultEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecInstance;
    webkitSpeechRecognition?: new () => SpeechRecInstance;
  }
}

export interface SpeechBundle {
  en: string;
  ta: string;
  tanglish: string;
  te: string;
  hi: string;
}

const LANG_TO_BCP47: Record<LanguageMode, string> = {
  en: "en-IN",
  tanglish: "ta-IN",
  ta: "ta-IN",
  te: "te-IN",
  hi: "hi-IN",
};

const MIC_UNSUPPORTED_MSG: Record<LanguageMode, string> = {
  en: "Live microphone capture isn't supported in this browser. Type below, use Wispr Flow, or tap a scenario.",
  ta: "இந்த உலாவியில் நேரடி மைக் வசதி இல்லை. கீழே தட்டச்சு செய்யுங்கள் அல்லது உதாரணத்தைத் தட்டவும்.",
  tanglish: "Indha browser-la direct mic support illa. Keela type pannunga illa oru quick option tap pannunga.",
  te: "ఈ బ్రౌజర్‌లో లైవ్ మైక్ సదుపాయం లేదు. దయచేసి క్రింద టైప్ చేయండి లేదా ఒక ఆప్షన్ ఎంచుకోండి.",
  hi: "इस ब्राउज़र में लाइव माइक समर्थित नहीं है। कृपया नीचे टाइप करें या कोई विकल्प चुनें।",
};

const MIC_DENIED_MSG: Record<LanguageMode, string> = {
  en: "Microphone permission blocked. Allow mic access in your browser, or type / tap an option below.",
  ta: "மைக் அனுமதி மறுக்கப்பட்டது. உலாவி அமைப்பில் அனுமதி அளிக்கவும் அல்லது கீழே தட்டச்சு செய்யவும்.",
  tanglish: "Mic permission block aayirukku. Browser-la mic allow pannunga, illa keela type pannunga.",
  te: "మైక్ అనుమతి నిరాకరించబడింది. దయచేసి బ్రౌజర్‌లో అనుమతించండి లేదా క్రింద టైప్ చేయండి.",
  hi: "माइक की अनुमति बंद है। ब्राउज़र में अनुमति दें या नीचे टाइप करें।",
};

export function useVoiceEngine(
  language: LanguageMode,
  onFinalTranscript: (text: string, confidence: number) => void
) {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [asrError, setAsrError] = useState<string | null>(null);
  const [micBars, setMicBars] = useState<number[]>(Array(16).fill(14));
  const [noiseSuppressionOn, setNoiseSuppressionOn] = useState(true);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  const recRef = useRef<SpeechRecInstance | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const ttsBlobCacheRef = useRef<Map<string, Blob>>(new Map());
  const speakSeqRef = useRef(0);
  const onFinalRef = useRef(onFinalTranscript);
  onFinalRef.current = onFinalTranscript;

  const speechSupported =
    typeof window !== "undefined" && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  const ttsSupported = typeof window !== "undefined";

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const loadVoices = () => setVoices(window.speechSynthesis.getVoices());
    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
  }, []);

  const cleanupAudioInput = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    setMicBars(Array(16).fill(14));
  }, []);

  const stopListening = useCallback(() => {
    try {
      recRef.current?.stop();
    } catch {
      // ignore stop errors
    }
    setIsListening(false);
    cleanupAudioInput();
  }, [cleanupAudioInput]);

  const stopSpeaking = useCallback(() => {
    speakSeqRef.current += 1;
    if (ttsAbortRef.current) {
      ttsAbortRef.current.abort();
      ttsAbortRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const startListening = useCallback(async () => {
    setAsrError(null);
    setInterimText("");

    if (!speechSupported) {
      setAsrError(MIC_UNSUPPORTED_MSG[language]);
      return;
    }

    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            noiseSuppression: noiseSuppressionOn,
            echoCancellation: noiseSuppressionOn,
            autoGainControl: true,
          },
        });
        streamRef.current = stream;
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          audioCtxRef.current = ctx;
          const src = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          src.connect(analyser);
          const data = new Uint8Array(analyser.frequencyBinCount);
          const tick = () => {
            analyser.getByteFrequencyData(data);
            const bars = Array.from({ length: 16 }, (_, i) => {
              const val = data[i % data.length] || 0;
              return Math.max(14, Math.min(100, Math.round((val / 255) * 100)));
            });
            setMicBars(bars);
            rafRef.current = requestAnimationFrame(tick);
          };
          tick();
        }
      }
    } catch {
      setAsrError(MIC_DENIED_MSG[language]);
      return;
    }

    const RecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!RecognitionCtor) return;
    const rec = new RecognitionCtor();
    rec.lang = LANG_TO_BCP47[language] || "en-IN";
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;

    let finalStr = "";
    let finalConf = 0.92;
    let submitted = false;

    rec.onresult = (event) => {
      let combined = "";
      let hasFinal = false;
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        const alt = res?.[0];
        if (alt) {
          combined += alt.transcript + " ";
          if (alt.confidence > 0) finalConf = alt.confidence;
        }
        if (res?.isFinal) {
          hasFinal = true;
        }
      }
      finalStr = combined.trim();
      setInterimText(finalStr);
      if (hasFinal && finalStr && !submitted) {
        submitted = true;
        setInterimText("");
        onFinalRef.current(finalStr, finalConf);
        try {
          rec.stop();
        } catch {
          // ignore stop errors
        }
      }
    };

    rec.onerror = (err) => {
      if (err.error === "not-allowed") {
        setAsrError(MIC_DENIED_MSG[language]);
      } else if (err.error !== "aborted") {
        setAsrError(`${MIC_UNSUPPORTED_MSG[language]} (${err.error})`);
      }
      stopListening();
    };

    rec.onend = () => {
      setIsListening(false);
      cleanupAudioInput();
      if (!submitted && finalStr.trim()) {
        submitted = true;
        setInterimText("");
        onFinalRef.current(finalStr.trim(), finalConf);
      }
    };

    recRef.current = rec;
    setIsListening(true);
    rec.start();
  }, [cleanupAudioInput, language, noiseSuppressionOn, speechSupported, stopListening]);

  const fallbackBrowserSpeak = useCallback(
    (text: string, targetLang: LanguageMode) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window) || !text.trim()) return;
      const availableVoices = voices.length > 0 ? voices : window.speechSynthesis.getVoices();
      const prefix = targetLang === "tanglish" ? "ta" : targetLang;
      const matching = availableVoices.find((v) => v.lang.toLowerCase().startsWith(prefix));
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = LANG_TO_BCP47[targetLang] || "en-IN";
      if (matching) utter.voice = matching;
      utter.rate = 0.96;
      utter.onstart = () => setIsSpeaking(true);
      utter.onend = () => setIsSpeaking(false);
      utter.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utter);
    },
    [voices]
  );

  /**
   * Speaks natively in the EXACT selected language using backend neural TTS (/api/tts),
   * falling back smoothly to browser speechSynthesis if offline.
   */
  const speakSmart = useCallback(
    async (bundle: SpeechBundle | string, overrideLang?: LanguageMode) => {
      stopSpeaking();
      const seq = speakSeqRef.current;
      const targetLang = overrideLang || language;

      // Pick authentic native script matching the language switch!
      // For Tanglish, speak authentic Tamil script (ta) via ta-IN neural voice so it sounds 100% natural!
      let textToSpeak = "";
      if (typeof bundle === "string") {
        textToSpeak = bundle;
      } else if (targetLang === "ta" || targetLang === "tanglish") {
        textToSpeak = bundle.ta || bundle.en;
      } else if (targetLang === "te") {
        textToSpeak = bundle.te || bundle.en;
      } else if (targetLang === "hi") {
        textToSpeak = bundle.hi || bundle.en;
      } else {
        textToSpeak = bundle.en;
      }

      if (!textToSpeak.trim()) return;

      const controller = new AbortController();
      ttsAbortRef.current = controller;

      try {
        setIsSpeaking(true);
        const cacheKey = `${targetLang}::${textToSpeak}`;
        let blob = ttsBlobCacheRef.current.get(cacheKey);
        if (!blob) {
          const res = await fetch("/api/tts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: textToSpeak, language: targetLang }),
            signal: controller.signal,
          });
          if (seq !== speakSeqRef.current) return;
          if (!res.ok) throw new Error("TTS fallback");
          blob = await res.blob();
          if (seq !== speakSeqRef.current) return;
          ttsBlobCacheRef.current.set(cacheKey, blob);
          if (ttsBlobCacheRef.current.size > 64) {
            const oldestKey = ttsBlobCacheRef.current.keys().next().value;
            if (oldestKey) ttsBlobCacheRef.current.delete(oldestKey);
          }
        }
        const url = URL.createObjectURL(blob);
        audioUrlRef.current = url;
        const audio = new Audio(url);
        audioElRef.current = audio;
        audio.onended = () => {
          if (seq === speakSeqRef.current) setIsSpeaking(false);
          if (audioUrlRef.current) {
            URL.revokeObjectURL(audioUrlRef.current);
            audioUrlRef.current = null;
          }
        };
        audio.onerror = () => {
          if (seq !== speakSeqRef.current) return;
          setIsSpeaking(false);
          fallbackBrowserSpeak(textToSpeak, targetLang);
        };
        await audio.play();
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (seq !== speakSeqRef.current) return;
        setIsSpeaking(false);
        fallbackBrowserSpeak(textToSpeak, targetLang);
      }
    },
    [fallbackBrowserSpeak, language, stopSpeaking]
  );

  useEffect(() => {
    return () => {
      stopListening();
      stopSpeaking();
    };
  }, [stopListening, stopSpeaking]);

  return {
    isListening,
    isSpeaking,
    interimText,
    asrError,
    micBars,
    noiseSuppressionOn,
    setNoiseSuppressionOn,
    speechSupported,
    ttsSupported,
    startListening,
    stopListening,
    speakSmart,
    stopSpeaking,
  };
}
