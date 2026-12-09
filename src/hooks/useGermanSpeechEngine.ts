import { useCallback, useEffect, useRef, useState } from "react";
import type { AudioEngineId, SpeechEvaluationResult } from "../types/curriculum";
import { blobTo16kMonoPcm } from "../utils/audioResampler";
import { evaluateGermanLocally } from "../utils/localGermanEvaluator";

interface SpeakOptions {
  speed?: "normal" | "slow";
  engine?: AudioEngineId;
  voiceName?: "Kore" | "Charon" | "Puck" | "Fenrir" | "Zephyr";
}

export interface LocalModelStatus {
  state: "idle" | "checking" | "downloading" | "ready" | "error";
  cached: boolean;
  progressPercent: number;
  statusDetail: string;
  backend?: "webgpu" | "wasm" | null;
  error: string | null;
}

export type EvaluationSource =
  | "whisper_gemini"
  | "whisper_local"
  | "gemini_audio"
  | "browser_local"
  | null;

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const byteChars = atob(base64);
  const byteNumbers = new Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i += 1) {
    byteNumbers[i] = byteChars.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  const blob = new Blob([byteArray], { type: mimeType });
  return URL.createObjectURL(blob);
}

export function useGermanPronunciation() {
  const [activeText, setActiveText] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [piperStatus, setPiperStatus] = useState<LocalModelStatus>({
    state: "checking",
    cached: false,
    progressPercent: 0,
    statusDetail: "Checking local German voice",
    error: null,
  });

  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const quotaExhaustedRef = useRef(false);
  const piperWorkerRef = useRef<Worker | null>(null);
  const pendingSynthRef = useRef<
    Map<
      string,
      {
        resolve: (blobUrl: string) => void;
        reject: (err: Error) => void;
      }
    >
  >(new Map());
  const preloadPromiseRef = useRef<{
    resolve: () => void;
    reject: (err: Error) => void;
  } | null>(null);
  const piperStatusRef = useRef(piperStatus);
  piperStatusRef.current = piperStatus;

  const getOrCreatePiperWorker = useCallback((): Worker | null => {
    if (typeof window === "undefined" || typeof Worker === "undefined") {
      return null;
    }
    if (piperWorkerRef.current) {
      return piperWorkerRef.current;
    }

    const worker = new Worker(new URL("../workers/piperTts.worker.ts", import.meta.url), {
      type: "module",
    });

    worker.onmessage = (
      event: MessageEvent<
        | { type: "status"; cached: boolean; ready: boolean }
        | { type: "progress"; percent: number; loaded: number; total: number }
        | { type: "ready"; cached: boolean }
        | { type: "cleared" }
        | { type: "audio"; id: string; buffer: ArrayBuffer; mimeType: string }
        | { type: "error"; id?: string; error: string }
      >
    ) => {
      const msg = event.data;

      if (msg.type === "status") {
        setPiperStatus({
          state: msg.ready ? "ready" : "idle",
          cached: msg.cached,
          progressPercent: msg.cached ? 100 : 0,
          statusDetail: msg.cached ? "Cached in browser" : "Download required (~113 MB)",
          error: null,
        });
        return;
      }

      if (msg.type === "progress") {
        setPiperStatus((prev) => ({
          ...prev,
          state: "downloading",
          progressPercent: msg.percent,
          statusDetail: `Downloading Thorsten-High (${msg.percent}%)`,
          error: null,
        }));
        return;
      }

      if (msg.type === "ready") {
        setPiperStatus({
          state: "ready",
          cached: true,
          progressPercent: 100,
          statusDetail: "Thorsten-High ready offline",
          error: null,
        });
        if (preloadPromiseRef.current) {
          preloadPromiseRef.current.resolve();
          preloadPromiseRef.current = null;
        }
        return;
      }

      if (msg.type === "cleared") {
        setPiperStatus({
          state: "idle",
          cached: false,
          progressPercent: 0,
          statusDetail: "Cache cleared",
          error: null,
        });
        return;
      }

      if (msg.type === "audio") {
        const pending = pendingSynthRef.current.get(msg.id);
        if (pending) {
          pendingSynthRef.current.delete(msg.id);
          const blob = new Blob([msg.buffer], { type: msg.mimeType || "audio/wav" });
          const url = URL.createObjectURL(blob);
          pending.resolve(url);
        }
        return;
      }

      if (msg.type === "error") {
        if (msg.id) {
          const pending = pendingSynthRef.current.get(msg.id);
          if (pending) {
            pendingSynthRef.current.delete(msg.id);
            pending.reject(new Error(msg.error));
          }
        } else {
          setPiperStatus((prev) => ({
            ...prev,
            state: "error",
            statusDetail: "Download failed",
            error: msg.error,
          }));
          if (preloadPromiseRef.current) {
            preloadPromiseRef.current.reject(new Error(msg.error));
            preloadPromiseRef.current = null;
          }
        }
      }
    };

    piperWorkerRef.current = worker;
    return worker;
  }, []);

  useEffect(() => {
    const worker = getOrCreatePiperWorker();
    if (worker) {
      worker.postMessage({ type: "check" });
    } else {
      setPiperStatus({
        state: "error",
        cached: false,
        progressPercent: 0,
        statusDetail: "Web Workers unsupported",
        error: "Web Workers are unavailable in this browser.",
      });
    }

    const cache = audioCacheRef.current;
    const pendingMap = pendingSynthRef.current;
    return () => {
      pendingMap.forEach((entry) => entry.reject(new Error("Audio engine unmounted.")));
      pendingMap.clear();
      if (piperWorkerRef.current) {
        piperWorkerRef.current.terminate();
        piperWorkerRef.current = null;
      }
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
    };
  }, [getOrCreatePiperWorker]);

  const stop = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
      audioElRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setActiveText(null);
    setIsLoading(false);
  }, []);

  const preloadPiper = useCallback((): Promise<void> => {
    const worker = getOrCreatePiperWorker();
    if (!worker) {
      return Promise.reject(new Error("Local neural audio requires Web Workers."));
    }
    if (piperStatusRef.current.state === "ready") {
      return Promise.resolve();
    }
    setPiperStatus((prev) => ({
      ...prev,
      state: "downloading",
      progressPercent: prev.cached ? 100 : Math.max(prev.progressPercent, 1),
      statusDetail: prev.cached ? "Initializing Thorsten-High..." : "Starting download (~113 MB)...",
      error: null,
    }));
    return new Promise<void>((resolve, reject) => {
      preloadPromiseRef.current = { resolve, reject };
      worker.postMessage({ type: "preload", origin: window.location.origin });
    });
  }, [getOrCreatePiperWorker]);

  const clearPiperCache = useCallback(() => {
    const worker = getOrCreatePiperWorker();
    audioCacheRef.current.forEach((url, key) => {
      if (key.startsWith("local_piper:")) {
        URL.revokeObjectURL(url);
        audioCacheRef.current.delete(key);
      }
    });
    if (worker) {
      worker.postMessage({ type: "clear" });
    }
  }, [getOrCreatePiperWorker]);

  const speakWithBrowser = useCallback((text: string, speed: "normal" | "slow") => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setNotice("Speech synthesis is unavailable in this browser.");
      setActiveText(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "de-DE";
    utterance.rate = speed === "slow" ? 0.72 : 0.96;

    const voices = window.speechSynthesis.getVoices();
    const germanVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith("de-de")) ||
      voices.find((v) => v.lang.toLowerCase().startsWith("de"));
    if (germanVoice) {
      utterance.voice = germanVoice;
    }

    utterance.onend = () => setActiveText(null);
    utterance.onerror = () => {
      setActiveText(null);
      setNotice("Unable to play browser German voice.");
    };

    setActiveText(text);
    window.speechSynthesis.speak(utterance);
  }, []);

  const speak = useCallback(
    async (text: string, options: SpeakOptions = {}) => {
      const cleanText = text.trim();
      if (!cleanText) return;

      const speed = options.speed ?? "normal";
      const engine: AudioEngineId = options.engine ?? "gemini";
      const voiceName = options.voiceName ?? "Kore";

      stop();
      setNotice(null);

      if (engine === "browser") {
        quotaExhaustedRef.current = false;
        speakWithBrowser(cleanText, speed);
        return;
      }

      const playWavUrl = async (url: string) => {
        const audio = new Audio(url);
        audio.playbackRate = speed === "slow" ? 0.75 : 1.0;
        audio.preservesPitch = true;
        audioElRef.current = audio;
        setActiveText(cleanText);
        audio.onended = () => {
          setActiveText(null);
          audioElRef.current = null;
        };
        audio.onerror = () => {
          setActiveText(null);
          audioElRef.current = null;
          speakWithBrowser(cleanText, speed);
        };
        await audio.play();
      };

      // Local Piper Thorsten-High (30M ONNX in browser Web Worker + OPFS)
      if (engine === "local_piper") {
        const localCacheKey = `local_piper:${cleanText}`;
        const cachedLocalUrl = audioCacheRef.current.get(localCacheKey);
        if (cachedLocalUrl) {
          try {
            await playWavUrl(cachedLocalUrl);
            return;
          } catch {
            // Fall through if playback was interrupted
          }
        }

        const currentStatus = piperStatusRef.current;
        if (!currentStatus.cached && currentStatus.state !== "ready") {
          setNotice(
            currentStatus.state === "downloading"
              ? `Downloading Thorsten-High (${currentStatus.progressPercent}%) — playing browser voice until download completes.`
              : "Offline German voice (113 MB) is not downloaded yet — click Download Offline Voice above, using browser voice meanwhile."
          );
          speakWithBrowser(cleanText, speed);
          return;
        }

        const worker = getOrCreatePiperWorker();
        if (!worker) {
          speakWithBrowser(cleanText, speed);
          return;
        }

        setIsLoading(true);
        setActiveText(cleanText);
        try {
          const synthId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
          const url = await new Promise<string>((resolve, reject) => {
            pendingSynthRef.current.set(synthId, { resolve, reject });
            worker.postMessage({
              type: "synthesize",
              id: synthId,
              text: cleanText,
              origin: window.location.origin,
            });
          });
          audioCacheRef.current.set(localCacheKey, url);
          setPiperStatus((prev) => ({
            ...prev,
            state: "ready",
            cached: true,
            progressPercent: 100,
            statusDetail: "Thorsten-High ready offline",
          }));
          setIsLoading(false);
          await playWavUrl(url);
          return;
        } catch (err: unknown) {
          setIsLoading(false);
          const msg =
            err instanceof Error
              ? `${err.message} — switched to browser German voice.`
              : "Local Piper voice unavailable; switched to browser voice.";
          setNotice(msg);
          speakWithBrowser(cleanText, speed);
          return;
        }
      }

      // Gemini Cloud TTS (with server fallback chain + browser voice fallback)
      const cacheKey = `${voiceName}:${cleanText}`;
      const cachedUrl = audioCacheRef.current.get(cacheKey);

      if (cachedUrl) {
        try {
          await playWavUrl(cachedUrl);
          return;
        } catch {
          // Fall through to synthesis if cached blob playback blocked
        }
      }

      if (quotaExhaustedRef.current) {
        setNotice(
          "Daily Gemini TTS quota reached — switch to Local (Piper) for unlimited offline voice, or using browser German voice."
        );
        speakWithBrowser(cleanText, speed);
        return;
      }

      setIsLoading(true);
      setActiveText(cleanText);
      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: cleanText, voice: voiceName }),
        });

        const data = (await res.json()) as {
          audioBase64?: string;
          mimeType?: string;
          error?: string;
          code?: string;
        };

        if (!res.ok) {
          if (res.status === 429 || data.code === "QUOTA_EXHAUSTED") {
            quotaExhaustedRef.current = true;
          }
          throw new Error(data.error || "Native voice service unavailable; using instant browser voice.");
        }

        if (!data.audioBase64) {
          throw new Error("Empty audio payload received.");
        }

        const objectUrl = base64ToBlobUrl(data.audioBase64, data.mimeType || "audio/wav");
        audioCacheRef.current.set(cacheKey, objectUrl);
        setIsLoading(false);
        await playWavUrl(objectUrl);
      } catch (err: unknown) {
        setIsLoading(false);
        const msg = err instanceof Error ? err.message : "Switched to browser German voice.";
        setNotice(msg);
        speakWithBrowser(cleanText, speed);
      }
    },
    [getOrCreatePiperWorker, speakWithBrowser, stop]
  );

  return {
    speak,
    stop,
    activeText,
    isLoading,
    notice,
    clearNotice: () => setNotice(null),
    piperStatus,
    preloadPiper,
    clearPiperCache,
  };
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionResultEvent {
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

export function useSpeechArticulationEvaluator() {
  const [isRecording, setIsRecording] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [micLevel, setMicLevel] = useState(0);
  const [evaluation, setEvaluation] = useState<SpeechEvaluationResult | null>(null);
  const [evaluationSource, setEvaluationSource] = useState<EvaluationSource>(null);
  const [error, setError] = useState<string | null>(null);
  const [whisperStatus, setWhisperStatus] = useState<LocalModelStatus>({
    state: "checking",
    cached: false,
    progressPercent: 0,
    statusDetail: "Checking local Whisper cache",
    backend: null,
    error: null,
  });

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const transcriptRef = useRef("");

  const whisperWorkerRef = useRef<Worker | null>(null);
  const whisperLoadPromiseRef = useRef<{
    resolve: () => void;
    reject: (err: Error) => void;
  } | null>(null);
  const pendingTranscribeRef = useRef<
    Map<
      string,
      {
        resolve: (result: { text: string; backend: "webgpu" | "wasm" | null }) => void;
        reject: (err: Error) => void;
      }
    >
  >(new Map());
  const whisperStatusRef = useRef(whisperStatus);
  whisperStatusRef.current = whisperStatus;

  const getOrCreateWhisperWorker = useCallback((): Worker | null => {
    if (typeof window === "undefined" || typeof Worker === "undefined") {
      return null;
    }
    if (whisperWorkerRef.current) {
      return whisperWorkerRef.current;
    }

    const worker = new Worker(new URL("../workers/whisperStt.worker.ts", import.meta.url), {
      type: "module",
    });

    worker.onmessage = (
      event: MessageEvent<
        | { type: "status"; cached: boolean; ready: boolean; backend: "webgpu" | "wasm" | null }
        | { type: "progress"; percent: number; statusDetail: string }
        | { type: "ready"; backend: "webgpu" | "wasm" | null; cached: boolean }
        | { type: "cleared" }
        | { type: "transcript"; id: string; text: string; backend: "webgpu" | "wasm" | null }
        | { type: "error"; id?: string; error: string }
      >
    ) => {
      const msg = event.data;

      if (msg.type === "status") {
        setWhisperStatus({
          state: msg.ready ? "ready" : "idle",
          cached: msg.cached,
          progressPercent: msg.cached ? 100 : 0,
          statusDetail: msg.cached ? "Cached in browser" : "Optional local STT (~250 MB)",
          backend: msg.backend,
          error: null,
        });
        return;
      }

      if (msg.type === "progress") {
        setWhisperStatus((prev) => ({
          ...prev,
          state: "downloading",
          progressPercent: msg.percent,
          statusDetail: msg.statusDetail,
          error: null,
        }));
        return;
      }

      if (msg.type === "ready") {
        setWhisperStatus({
          state: "ready",
          cached: true,
          progressPercent: 100,
          statusDetail: msg.backend === "webgpu" ? "WebGPU Ready" : "WASM Ready",
          backend: msg.backend,
          error: null,
        });
        if (whisperLoadPromiseRef.current) {
          whisperLoadPromiseRef.current.resolve();
          whisperLoadPromiseRef.current = null;
        }
        return;
      }

      if (msg.type === "cleared") {
        setWhisperStatus({
          state: "idle",
          cached: false,
          progressPercent: 0,
          statusDetail: "Whisper cache cleared",
          backend: null,
          error: null,
        });
        return;
      }

      if (msg.type === "transcript") {
        setWhisperStatus((prev) => ({
          ...prev,
          state: "ready",
          cached: true,
          backend: msg.backend ?? prev.backend,
          statusDetail:
            (msg.backend ?? prev.backend) === "webgpu" ? "WebGPU Ready" : "WASM Ready",
        }));
        const pending = pendingTranscribeRef.current.get(msg.id);
        if (pending) {
          pendingTranscribeRef.current.delete(msg.id);
          pending.resolve({ text: msg.text, backend: msg.backend });
        }
        return;
      }

      if (msg.type === "error") {
        if (msg.id) {
          const pending = pendingTranscribeRef.current.get(msg.id);
          if (pending) {
            pendingTranscribeRef.current.delete(msg.id);
            pending.reject(new Error(msg.error));
          }
        } else {
          setWhisperStatus((prev) => ({
            ...prev,
            state: "error",
            statusDetail: "Whisper initialization failed",
            error: msg.error,
          }));
          if (whisperLoadPromiseRef.current) {
            whisperLoadPromiseRef.current.reject(new Error(msg.error));
            whisperLoadPromiseRef.current = null;
          }
        }
      }
    };

    whisperWorkerRef.current = worker;
    return worker;
  }, []);

  const cleanupStreams = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if already ended
      }
      recognitionRef.current = null;
    }
    setMicLevel(0);
  }, []);

  useEffect(() => {
    const worker = getOrCreateWhisperWorker();
    if (worker) {
      worker.postMessage({ type: "check" });
    } else {
      setWhisperStatus({
        state: "error",
        cached: false,
        progressPercent: 0,
        statusDetail: "Web Workers unsupported",
        backend: null,
        error: "Web Workers are unavailable in this browser.",
      });
    }

    const pendingMap = pendingTranscribeRef.current;
    return () => {
      cleanupStreams();
      pendingMap.forEach((entry) => entry.reject(new Error("Speech evaluator unmounted.")));
      pendingMap.clear();
      if (whisperWorkerRef.current) {
        whisperWorkerRef.current.terminate();
        whisperWorkerRef.current = null;
      }
    };
  }, [cleanupStreams, getOrCreateWhisperWorker]);

  const loadWhisperModel = useCallback((): Promise<void> => {
    const worker = getOrCreateWhisperWorker();
    if (!worker) {
      return Promise.reject(new Error("Web Workers are unavailable for Whisper Small."));
    }
    if (whisperStatusRef.current.state === "ready") {
      return Promise.resolve();
    }
    setWhisperStatus((prev) => ({
      ...prev,
      state: "downloading",
      progressPercent: prev.cached ? 90 : Math.max(prev.progressPercent, 1),
      statusDetail: prev.cached ? "Warming up Whisper Small..." : "Downloading Whisper Small (~250 MB)...",
      error: null,
    }));
    return new Promise<void>((resolve, reject) => {
      whisperLoadPromiseRef.current = { resolve, reject };
      worker.postMessage({ type: "preload", origin: window.location.origin });
    });
  }, [getOrCreateWhisperWorker]);

  const clearWhisperCache = useCallback(() => {
    const worker = getOrCreateWhisperWorker();
    if (worker) {
      worker.postMessage({ type: "clear" });
    }
  }, [getOrCreateWhisperWorker]);

  const startRecording = useCallback(async () => {
    setError(null);
    setEvaluation(null);
    setEvaluationSource(null);
    setLiveTranscript("");
    transcriptRef.current = "";
    chunksRef.current = [];

    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Microphone capture is not supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Setup live microphone meter
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const audioCtx = new AudioCtx();
        audioCtxRef.current = audioCtx;
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        const updateMeter = () => {
          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i += 1) {
            sum += dataArray[i];
          }
          const avg = sum / dataArray.length / 255;
          setMicLevel(Math.min(1, avg * 2.2));
          rafRef.current = requestAnimationFrame(updateMeter);
        };
        rafRef.current = requestAnimationFrame(updateMeter);
      }

      // Setup MediaRecorder
      const preferredMime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "";

      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };
      recorder.start(150);
      mediaRecorderRef.current = recorder;

      // Setup real-time browser SpeechRecognition (de-DE)
      const SpeechRec =
        (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionInstance })
          .SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionInstance })
          .webkitSpeechRecognition;

      if (SpeechRec) {
        const recognition = new SpeechRec();
        recognition.lang = "de-DE";
        recognition.interimResults = true;
        recognition.continuous = true;
        recognition.onresult = (event) => {
          let combined = "";
          for (let i = 0; i < event.results.length; i += 1) {
            combined += event.results[i][0].transcript + " ";
          }
          const cleaned = combined.trim();
          transcriptRef.current = cleaned;
          setLiveTranscript(cleaned);
        };
        recognition.onerror = () => {
          // Audio recording still works via MediaRecorder + Whisper even if browser STT is unavailable
        };
        recognition.start();
        recognitionRef.current = recognition;
      }

      setIsRecording(true);
    } catch {
      cleanupStreams();
      setError("Microphone access was denied. Allow microphone permissions to evaluate pronunciation.");
    }
  }, [cleanupStreams]);

  const stopAndEvaluate = useCallback(
    async (targetDe: string, targetIpa?: string): Promise<SpeechEvaluationResult | null> => {
      setIsRecording(false);

      const recorder = mediaRecorderRef.current;
      if (!recorder) {
        cleanupStreams();
        return null;
      }

      setIsEvaluating(true);

      const audioBlob = await new Promise<Blob>((resolve) => {
        recorder.onstop = () => {
          const mime = recorder.mimeType || "audio/webm";
          resolve(new Blob(chunksRef.current, { type: mime }));
        };
        if (recorder.state !== "inactive") {
          recorder.stop();
        } else {
          resolve(new Blob(chunksRef.current, { type: "audio/webm" }));
        }
      });

      cleanupStreams();

      let whisperTranscript = "";

      // Run on-device Whisper Small transcription when loaded or already cached locally
      const currentWhisper = whisperStatusRef.current;
      if (currentWhisper.state === "ready" || currentWhisper.cached) {
        const worker = getOrCreateWhisperWorker();
        if (worker && audioBlob.size > 0) {
          try {
            const pcm = await blobTo16kMonoPcm(audioBlob);
            const transcribeId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
            const localRes = await new Promise<{ text: string; backend: "webgpu" | "wasm" | null }>(
              (resolve, reject) => {
                pendingTranscribeRef.current.set(transcribeId, { resolve, reject });
                worker.postMessage(
                  {
                    type: "transcribe",
                    id: transcribeId,
                    pcm,
                    origin: window.location.origin,
                  },
                  [pcm.buffer]
                );
              }
            );
            whisperTranscript = localRes.text.trim();
            if (whisperTranscript) {
              setLiveTranscript(whisperTranscript);
            }
          } catch {
            // Fall through gracefully to Gemini audio / browser STT if local Whisper decode fails
          }
        }
      }

      try {
        const arrayBuffer = await audioBlob.arrayBuffer();
        const bytes = new Uint8Array(arrayBuffer);
        let binary = "";
        const chunkSize = 0x8000;
        for (let i = 0; i < bytes.length; i += chunkSize) {
          binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
        }
        const audioBase64 = btoa(binary);
        const cleanMime = (audioBlob.type || "audio/webm").split(";")[0];

        const res = await fetch("/api/evaluate-speech", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            audioBase64,
            mimeType: cleanMime,
            targetDe,
            targetIpa,
            browserTranscript: transcriptRef.current,
            whisperTranscript,
          }),
        });

        const payload = await res.json();
        if (!res.ok) {
          throw new Error(payload?.error || "Could not reach cloud phoneme coach.");
        }

        const result = payload as SpeechEvaluationResult;
        setEvaluation(result);
        setEvaluationSource(whisperTranscript ? "whisper_gemini" : "gemini_audio");
        setIsEvaluating(false);
        return result;
      } catch (err: unknown) {
        const bestLocalTranscript = whisperTranscript || transcriptRef.current;
        if (bestLocalTranscript) {
          const offlineResult = evaluateGermanLocally(targetDe, bestLocalTranscript, targetIpa);
          setEvaluation(offlineResult);
          setEvaluationSource(whisperTranscript ? "whisper_local" : "browser_local");
          setIsEvaluating(false);
          return offlineResult;
        }
        const msg = err instanceof Error ? err.message : "Speech evaluation failed.";
        setError(msg);
        setIsEvaluating(false);
        return null;
      }
    },
    [cleanupStreams, getOrCreateWhisperWorker]
  );

  const resetEvaluation = useCallback(() => {
    setEvaluation(null);
    setEvaluationSource(null);
    setLiveTranscript("");
    setError(null);
  }, []);

  return {
    isRecording,
    isEvaluating,
    liveTranscript,
    micLevel,
    evaluation,
    evaluationSource,
    error,
    whisperStatus,
    loadWhisperModel,
    clearWhisperCache,
    startRecording,
    stopAndEvaluate,
    resetEvaluation,
  };
}
