import {
  INFERENCE_PROGRESS_URL,
  TtsSession,
  WASM_BASE,
  remove,
  stored,
} from "@mintplex-labs/piper-tts-web";

const VOICE_ID = "de_DE-thorsten-high";

type WorkerRequest =
  | { type: "check" }
  | { type: "preload"; origin: string }
  | { type: "synthesize"; id: string; text: string; origin: string }
  | { type: "clear" };

interface WorkerGlobalLike {
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
  postMessage: (message: unknown, transfer?: Transferable[]) => void;
}

const workerScope = self as unknown as WorkerGlobalLike;

let session: TtsSession | null = null;
let initPromise: Promise<TtsSession> | null = null;

async function isVoiceCached(): Promise<boolean> {
  try {
    const models = await stored();
    return models.includes(VOICE_ID);
  } catch {
    return false;
  }
}

async function ensureSession(origin: string): Promise<TtsSession> {
  if (session?.ready) {
    return session;
  }
  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    const cleanOrigin = origin.replace(/\/$/, "");
    const created = await TtsSession.create({
      voiceId: VOICE_ID,
      wasmPaths: {
        onnxWasm: `${cleanOrigin}/ort-wasm/`,
        piperData: `${WASM_BASE}.data`,
        piperWasm: `${WASM_BASE}.wasm`,
      },
      progress: (p) => {
        if (p.url === INFERENCE_PROGRESS_URL) return;
        const percent =
          p.total > 0 ? Math.min(100, Math.max(0, Math.round((p.loaded / p.total) * 100))) : 0;
        workerScope.postMessage({
          type: "progress",
          percent,
          loaded: p.loaded,
          total: p.total,
        });
      },
    });
    created.ready = true;
    session = created;
    return created;
  })().catch((err) => {
    initPromise = null;
    session = null;
    TtsSession._instance = null;
    throw err;
  });

  return initPromise;
}

workerScope.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;

  try {
    if (msg.type === "check") {
      const cached = await isVoiceCached();
      workerScope.postMessage({
        type: "status",
        cached,
        ready: Boolean(session?.ready),
      });
      return;
    }

    if (msg.type === "preload") {
      await ensureSession(msg.origin);
      workerScope.postMessage({ type: "ready", cached: true });
      return;
    }

    if (msg.type === "synthesize") {
      const activeSession = await ensureSession(msg.origin);
      const wavBlob = await activeSession.predict(msg.text);
      const buffer = await wavBlob.arrayBuffer();
      workerScope.postMessage(
        {
          type: "audio",
          id: msg.id,
          buffer,
          mimeType: wavBlob.type || "audio/wav",
        },
        [buffer]
      );
      return;
    }

    if (msg.type === "clear") {
      session = null;
      initPromise = null;
      TtsSession._instance = null;
      try {
        await remove(VOICE_ID);
      } catch {
        // Ignore OPFS removal failure if not present
      }
      workerScope.postMessage({ type: "cleared" });
    }
  } catch (err: unknown) {
    const errorMessage =
      err instanceof Error ? err.message : "Local German Piper voice synthesis failed.";
    if (msg.type === "synthesize") {
      workerScope.postMessage({ type: "error", id: msg.id, error: errorMessage });
    } else {
      workerScope.postMessage({ type: "error", error: errorMessage });
    }
  }
};
