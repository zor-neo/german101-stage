import {
  env,
  pipeline,
  type AutomaticSpeechRecognitionPipeline,
} from "@huggingface/transformers";

const WHISPER_MODEL_ID = "onnx-community/whisper-small";

type WorkerRequest =
  | { type: "check" }
  | { type: "preload"; origin: string }
  | { type: "transcribe"; id: string; pcm: Float32Array; origin: string }
  | { type: "clear" };

interface WorkerGlobalLike {
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
  postMessage: (message: unknown, transfer?: Transferable[]) => void;
}

const workerScope = self as unknown as WorkerGlobalLike;

let transcriber: AutomaticSpeechRecognitionPipeline | null = null;
let loadPromise: Promise<AutomaticSpeechRecognitionPipeline> | null = null;
let activeBackend: "webgpu" | "wasm" | null = null;

async function hasWebGpuSupport(): Promise<boolean> {
  try {
    const nav = navigator as unknown as {
      gpu?: { requestAdapter: () => Promise<unknown | null> };
    };
    if (!nav.gpu) return false;
    const adapter = await nav.gpu.requestAdapter();
    return Boolean(adapter);
  } catch {
    return false;
  }
}

async function isWhisperCached(): Promise<boolean> {
  try {
    if (typeof caches === "undefined") return false;
    const cache = await caches.open("transformers-cache");
    const keys = await cache.keys();
    return keys.some((req) => req.url.includes("whisper-small"));
  } catch {
    return false;
  }
}

function configureEnv(origin: string) {
  const cleanOrigin = origin.replace(/\/$/, "");
  env.allowLocalModels = false;
  if (env.backends?.onnx?.wasm) {
    env.backends.onnx.wasm.wasmPaths = `${cleanOrigin}/ort-wasm/`;
    env.backends.onnx.wasm.numThreads = self.crossOriginIsolated
      ? Math.min(4, navigator.hardwareConcurrency || 2)
      : 1;
  }
}

async function ensureTranscriber(origin: string): Promise<AutomaticSpeechRecognitionPipeline> {
  if (transcriber) {
    return transcriber;
  }
  if (loadPromise) {
    return loadPromise;
  }

  configureEnv(origin);

  const fileProgress = new Map<string, { loaded: number; total: number }>();

  const handleProgress = (info: {
    status?: string;
    file?: string;
    progress?: number;
    loaded?: number;
    total?: number;
  }) => {
    if (info.file && typeof info.loaded === "number" && typeof info.total === "number" && info.total > 0) {
      fileProgress.set(info.file, { loaded: info.loaded, total: info.total });
      let sumLoaded = 0;
      let sumTotal = 0;
      fileProgress.forEach((v) => {
        sumLoaded += v.loaded;
        sumTotal += v.total;
      });
      const percent = sumTotal > 0 ? Math.min(100, Math.round((sumLoaded / sumTotal) * 100)) : 0;
      workerScope.postMessage({
        type: "progress",
        percent,
        statusDetail: info.file.split("/").pop() ?? "Downloading weights",
      });
    } else if (typeof info.progress === "number") {
      workerScope.postMessage({
        type: "progress",
        percent: Math.min(100, Math.round(info.progress)),
        statusDetail: info.status ?? "Loading Whisper Small",
      });
    }
  };

  loadPromise = (async () => {
    const canUseWebGpu = await hasWebGpuSupport();
    if (canUseWebGpu) {
      try {
        const pipe = await pipeline("automatic-speech-recognition", WHISPER_MODEL_ID, {
          device: "webgpu",
          dtype: {
            encoder_model: "fp16",
            decoder_model_merged: "q4",
          },
          progress_callback: handleProgress,
        });
        transcriber = pipe;
        activeBackend = "webgpu";
        return pipe;
      } catch {
        fileProgress.clear();
      }
    }

    const wasmPipe = await pipeline("automatic-speech-recognition", WHISPER_MODEL_ID, {
      device: "wasm",
      dtype: "q8",
      progress_callback: handleProgress,
    });
    transcriber = wasmPipe;
    activeBackend = "wasm";
    return wasmPipe;
  })().catch((err) => {
    loadPromise = null;
    transcriber = null;
    activeBackend = null;
    throw err;
  });

  return loadPromise;
}

workerScope.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;

  try {
    if (msg.type === "check") {
      const cached = await isWhisperCached();
      workerScope.postMessage({
        type: "status",
        cached,
        ready: Boolean(transcriber),
        backend: activeBackend,
      });
      return;
    }

    if (msg.type === "preload") {
      await ensureTranscriber(msg.origin);
      workerScope.postMessage({
        type: "ready",
        backend: activeBackend,
        cached: true,
      });
      return;
    }

    if (msg.type === "transcribe") {
      const pipe = await ensureTranscriber(msg.origin);
      const output = await pipe(msg.pcm, {
        language: "de",
        task: "transcribe",
        chunk_length_s: 30,
        stride_length_s: 5,
        return_timestamps: false,
      });

      const text = Array.isArray(output)
        ? output.map((item) => item.text).join(" ").trim()
        : (output.text ?? "").trim();

      workerScope.postMessage({
        type: "transcript",
        id: msg.id,
        text,
        backend: activeBackend,
      });
      return;
    }

    if (msg.type === "clear") {
      if (transcriber) {
        try {
          await transcriber.dispose();
        } catch {
          // Ignore dispose error
        }
      }
      transcriber = null;
      loadPromise = null;
      activeBackend = null;
      if (typeof caches !== "undefined") {
        await caches.delete("transformers-cache");
      }
      workerScope.postMessage({ type: "cleared" });
    }
  } catch (err: unknown) {
    const errorMessage =
      err instanceof Error ? err.message : "Local Whisper Small transcription failed.";
    if (msg.type === "transcribe") {
      workerScope.postMessage({ type: "error", id: msg.id, error: errorMessage });
    } else {
      workerScope.postMessage({ type: "error", error: errorMessage });
    }
  }
};
