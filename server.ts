import "dotenv/config";
import express from "express";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

const apiKey = process.env.GEMINI_API_KEY;

const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    })
  : null;

const ttsAi = apiKey
  ? new GoogleGenAI({
      apiKey,
      apiVersion: "v1beta",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    })
  : null;

// In-memory + disk WAV cache so repeated German audio never re-consumes TTS quota
const ttsCache = new Map<string, string>();
const MAX_CACHE_SIZE = 200;
const DISK_CACHE_DIR = path.resolve(__dirname, ".tts-cache");

function getCacheHash(key: string): string {
  return crypto.createHash("sha256").update(key).digest("hex");
}

function getCachedAudio(key: string): string | null {
  const memHit = ttsCache.get(key);
  if (memHit) return memHit;

  const filePath = path.join(DISK_CACHE_DIR, `${getCacheHash(key)}.wav`);
  if (fs.existsSync(filePath)) {
    const base64 = fs.readFileSync(filePath).toString("base64");
    setCachedAudio(key, base64, false);
    return base64;
  }
  return null;
}

function setCachedAudio(key: string, base64Wav: string, writeToDisk = true) {
  if (ttsCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey) {
      ttsCache.delete(oldestKey);
    }
  }
  ttsCache.set(key, base64Wav);

  if (writeToDisk) {
    try {
      fs.mkdirSync(DISK_CACHE_DIR, { recursive: true });
      const filePath = path.join(DISK_CACHE_DIR, `${getCacheHash(key)}.wav`);
      fs.writeFileSync(filePath, Buffer.from(base64Wav, "base64"));
    } catch {
      // Non-fatal if disk cache cannot be written
    }
  }
}

function sendGeminiError(res: express.Response, err: unknown, fallbackMessage: string) {
  const rawMessage = err instanceof Error ? err.message : fallbackMessage;
  if (rawMessage.includes("RESOURCE_EXHAUSTED") || rawMessage.includes("\"code\":429") || rawMessage.includes("429")) {
    res.status(429).json({
      code: "QUOTA_EXHAUSTED",
      error:
        "Daily free-tier Gemini TTS quota reached. Using browser German voice fallback; select a billing-enabled API key in Settings > Secrets to increase quota.",
    });
    return;
  }
  if (rawMessage.includes("PERMISSION_DENIED") || rawMessage.includes("API_KEY_INVALID")) {
    res.status(403).json({
      code: "AUTH_ERROR",
      error: "Gemini API key was rejected. Please verify your key in Settings > Secrets.",
    });
    return;
  }
  res.status(500).json({ error: rawMessage });
}

const ALLOWED_VOICES = new Set(["Kore", "Charon", "Puck", "Fenrir", "Zephyr"]);
const TTS_MODEL_CHAIN = ["gemini-3.8-flash-lite-tts", "gemini-3.8-flash-tts"] as const;
const modelCooldownUntil = new Map<string, number>();
const QUOTA_COOLDOWN_MS = 10 * 60 * 1000;

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  return msg.includes("RESOURCE_EXHAUSTED") || msg.includes("\"code\":429") || msg.includes("429");
}

function isAuthError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  return msg.includes("PERMISSION_DENIED") || msg.includes("API_KEY_INVALID");
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "15mb" }));

  // Serve exact version-matched ONNX Runtime Web WASM/MJS binaries for Piper & Whisper Web Workers
  const ortDistDir = path.resolve(__dirname, "node_modules/onnxruntime-web/dist");
  if (fs.existsSync(ortDistDir)) {
    app.use(
      "/ort-wasm",
      express.static(ortDistDir, {
        maxAge: "7d",
        setHeaders: (res, filePath) => {
          if (filePath.endsWith(".wasm")) {
            res.setHeader("Content-Type", "application/wasm");
          } else if (filePath.endsWith(".mjs")) {
            res.setHeader("Content-Type", "application/javascript; charset=utf-8");
          }
        },
      })
    );
  }

  // 1. German Native Pronunciation TTS Engine (with model fallback chain)
  app.post("/api/tts", async (req, res) => {
    try {
      if (!ttsAi) {
        res.status(503).json({
          error: "Gemini API key is not configured on the server.",
          code: "MISSING_API_KEY",
        });
        return;
      }

      const rawText = typeof req.body?.text === "string" ? req.body.text.trim() : "";
      if (!rawText || rawText.length > 400) {
        res.status(400).json({ error: "Please provide German text between 1 and 400 characters." });
        return;
      }

      const requestedVoice = typeof req.body?.voice === "string" ? req.body.voice : "Kore";
      const voiceName = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : "Kore";

      // Cache by voice + text only; client adjusts playbackRate (1.0x / 0.75x) cleanly
      const cacheKey = `${voiceName}:${rawText}`;
      const cached = getCachedAudio(cacheKey);
      if (cached) {
        res.json({ audioBase64: cached, mimeType: "audio/wav", cached: true, model: "cache" });
        return;
      }

      const now = Date.now();
      let lastError: unknown = null;

      for (const modelName of TTS_MODEL_CHAIN) {
        const blockedUntil = modelCooldownUntil.get(modelName) ?? 0;
        if (blockedUntil > now) {
          continue;
        }

        try {
          const response = await ttsAi.models.generateContent({
            model: modelName,
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: rawText,
                    speechMetadata: {
                      style:
                        "Speak clearly, warmly, and distinctly in standard High German (Hochdeutsch) as a native German language instructor.",
                    },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
            },
          });

          const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
          if (!base64Audio) {
            lastError = new Error(`No audio returned by ${modelName}.`);
            continue;
          }

          setCachedAudio(cacheKey, base64Audio);
          res.json({
            audioBase64: base64Audio,
            mimeType: "audio/wav",
            cached: false,
            model: modelName,
          });
          return;
        } catch (modelErr: unknown) {
          lastError = modelErr;
          if (isAuthError(modelErr)) {
            throw modelErr;
          }
          if (isQuotaError(modelErr)) {
            modelCooldownUntil.set(modelName, Date.now() + QUOTA_COOLDOWN_MS);
            console.warn(`TTS model ${modelName} hit quota; trying next fallback model.`);
          } else {
            console.warn(
              `TTS model ${modelName} failed:`,
              modelErr instanceof Error ? modelErr.message : modelErr
            );
          }
        }
      }

      if (lastError) {
        throw lastError;
      }

      res.status(429).json({
        code: "QUOTA_EXHAUSTED",
        error:
          "All Gemini TTS models have reached their free-tier quota. Using browser German voice fallback; select a billing-enabled API key in Settings > Secrets for higher quota.",
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to synthesize German speech.";
      console.error("TTS error:", message);
      sendGeminiError(res, err, "Failed to synthesize German speech.");
    }
  });

  // 2. Real-Time German Speech Articulation Evaluator
  app.post("/api/evaluate-speech", async (req, res) => {
    try {
      if (!ai) {
        res.status(503).json({
          error: "Gemini API key is not configured on the server.",
          code: "MISSING_API_KEY",
        });
        return;
      }

      const audioBase64 = typeof req.body?.audioBase64 === "string" ? req.body.audioBase64 : "";
      const mimeType = typeof req.body?.mimeType === "string" ? req.body.mimeType : "audio/webm";
      const targetDe = typeof req.body?.targetDe === "string" ? req.body.targetDe.trim() : "";
      const targetIpa = typeof req.body?.targetIpa === "string" ? req.body.targetIpa.trim() : "";
      const browserTranscript =
        typeof req.body?.browserTranscript === "string" ? req.body.browserTranscript.trim() : "";
      const whisperTranscript =
        typeof req.body?.whisperTranscript === "string" ? req.body.whisperTranscript.trim() : "";

      if (!targetDe) {
        res.status(400).json({ error: "Target German phrase is required." });
        return;
      }

      if (!audioBase64 && !whisperTranscript && !browserTranscript) {
        res.status(400).json({ error: "No audio recording or speech transcript was provided." });
        return;
      }

      const evaluationPrompt = `You are a native German phonetics and A1.1 articulation coach.
Evaluate the learner's pronunciation of the target German phrase:
Target German: "${targetDe}"
${targetIpa ? `Reference IPA: ${targetIpa}` : ""}
${whisperTranscript ? `Local Whisper Small (de) transcript: "${whisperTranscript}"` : ""}
${browserTranscript ? `Live browser STT transcript: "${browserTranscript}"` : ""}

Listen carefully to the learner's audio (if attached) and cross-check with the Whisper transcript to evaluate:
1. Accuracy of every word spoken against the target German phrase.
2. Authentic German phoneme articulation (e.g., rounded umlauts ü/ö/ä, palatal ich-Laut [ç] vs velar ach-Laut [x], uvular/tapped r, initial st/sp [ʃt/ʃp], diphthongs ei [aɪ] vs ie [iː], final consonant devoicing b/d/g, glottal stop before initial vowels).
3. Be encouraging, concrete, and tailored to an A1.1 beginner. Give physical tongue/lip placement tips where helpful.`;

      const parts = audioBase64
        ? [
            {
              inlineData: {
                mimeType,
                data: audioBase64,
              },
            },
            { text: evaluationPrompt },
          ]
        : [{ text: evaluationPrompt }];

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: { parts },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallScore: {
                type: Type.INTEGER,
                description: "Pronunciation accuracy score from 0 to 100.",
              },
              transcribedText: {
                type: Type.STRING,
                description: "Exact German words heard in the learner's recording.",
              },
              claritySummary: {
                type: Type.STRING,
                description: "Concise 1-2 sentence assessment of clarity and rhythm.",
              },
              wordFeedback: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    word: { type: Type.STRING },
                    status: {
                      type: Type.STRING,
                      description: "One of: accurate, close, needs_work",
                    },
                    note: {
                      type: Type.STRING,
                      description: "Short note on how this word sounded.",
                    },
                  },
                },
              },
              phonemeInsights: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    sound: {
                      type: Type.STRING,
                      description: "Specific German letter or sound cluster, e.g. ch, ü, sch, ei.",
                    },
                    tip: {
                      type: Type.STRING,
                      description: "Practical mouth/tongue articulation tip.",
                    },
                  },
                },
              },
              nextStep: {
                type: Type.STRING,
                description: "One concrete practice focus for the next attempt.",
              },
            },
          },
        },
      });

      const parsed = JSON.parse(response.text ?? "{}");
      res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Speech evaluation failed.";
      console.error("Evaluate speech error:", message);
      sendGeminiError(res, err, "Speech evaluation failed.");
    }
  });

  // 3. Interactive A1.1 Grammar & Sentence Structure Validator
  app.post("/api/grammar-check", async (req, res) => {
    try {
      if (!ai) {
        res.status(503).json({
          error: "Gemini API key is not configured on the server.",
          code: "MISSING_API_KEY",
        });
        return;
      }

      const sentence = typeof req.body?.sentence === "string" ? req.body.sentence.trim() : "";
      if (!sentence || sentence.length > 240) {
        res.status(400).json({ error: "Please enter a German sentence (1–240 characters)." });
        return;
      }

      const prompt = `You are a clear, supportive German A1.1 grammar instructor.
Analyze this learner's German sentence for A1.1 correctness—specifically checking:
- Verb-Second (V2) word order in statements / W-questions, or Verb-First (V1) in Yes/No questions
- Article usage (der/die/das, ein/eine, kein/keine, and Nominative vs. Accusative masculine den/einen/keinen)
- Present tense verb conjugation and noun capitalization.

Learner sentence: "${sentence}"`;

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isValid: { type: Type.BOOLEAN },
              correctedSentence: { type: Type.STRING },
              englishTranslation: { type: Type.STRING },
              ruleTag: {
                type: Type.STRING,
                description: "Primary grammar rule highlighted, e.g. V2 Word Order, Article & Case, Conjugation",
              },
              explanation: {
                type: Type.STRING,
                description: "Clear beginner-friendly explanation in 1-2 sentences.",
              },
              breakdown: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    token: { type: Type.STRING },
                    role: {
                      type: Type.STRING,
                      description: "Grammatical role: Vorfeld, Verb (Pos 2), Subject, Article, Noun, Object, Negation, Time",
                    },
                    note: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse(response.text ?? "{}");
      res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Grammar check failed.";
      console.error("Grammar check error:", message);
      sendGeminiError(res, err, "Grammar check failed.");
    }
  });

  // 4. Universal Single-Word English Meaning & Language Lookup (cached)
  const wordGlossCache = new Map<
    string,
    {
      word: string;
      detectedLang: "de" | "en";
      englishMeaning: string;
      germanEquivalent?: string;
      partOfSpeech: string;
      ipa?: string;
    }
  >();
  const MAX_GLOSS_CACHE = 600;

  app.post("/api/word-gloss", async (req, res) => {
    try {
      const rawWord = typeof req.body?.word === "string" ? req.body.word.trim() : "";
      const contextSentence =
        typeof req.body?.contextSentence === "string" ? req.body.contextSentence.trim().slice(0, 180) : "";

      if (!rawWord || rawWord.length > 60) {
        res.status(400).json({ error: "Please provide a word between 1 and 60 characters." });
        return;
      }

      const cacheKey = `${rawWord.toLowerCase()}::${contextSentence.slice(0, 60).toLowerCase()}`;
      const hit = wordGlossCache.get(cacheKey);
      if (hit) {
        res.json(hit);
        return;
      }

      if (!ai) {
        res.status(503).json({
          error: "Gemini API key is not configured on the server.",
          code: "MISSING_API_KEY",
        });
        return;
      }

      const prompt = `You are a concise German-English A1.1 dictionary assistant.
Analyze this German word as used in the context below:
Word: "${rawWord}"
${contextSentence ? `Context: "${contextSentence}"` : ""}

Return JSON with:
- detectedLang: "de" if it is a German word, otherwise "en".
- englishMeaning: clear, concrete English translation and brief A1 note in 3 to 12 words (for example: "bakery (die Bäckerei)" or "is opened / open"). Never return a vague phrase like "Dictionary entry".
- germanEquivalent: empty string for German words, or standard German A1 word if English.
- partOfSpeech: concise grammatical label, e.g. "Feminine Noun (die)", "Verb (lesen)", "Adjective", "Preposition".
- ipa: standard German IPA pronunciation if known.`;

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            required: ["detectedLang", "englishMeaning", "partOfSpeech"],
            properties: {
              word: { type: Type.STRING },
              detectedLang: { type: Type.STRING },
              englishMeaning: { type: Type.STRING },
              germanEquivalent: { type: Type.STRING },
              partOfSpeech: { type: Type.STRING },
              ipa: { type: Type.STRING },
            },
          },
        },
      });

      const rawJson = (response.text ?? "{}")
        .trim()
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "");

      const parsed = JSON.parse(rawJson) as {
        word?: string;
        detectedLang?: string;
        englishMeaning?: string;
        germanEquivalent?: string;
        partOfSpeech?: string;
        ipa?: string;
      };

      const meaning = typeof parsed.englishMeaning === "string" ? parsed.englishMeaning.trim() : "";
      if (!meaning || /^dictionary entry$/i.test(meaning)) {
        res.status(502).json({ error: "Incomplete meaning returned for word." });
        return;
      }

      const normalized = {
        word: parsed.word?.trim() || rawWord,
        detectedLang: (parsed.detectedLang === "de" ? "de" : "en") as "de" | "en",
        englishMeaning: meaning,
        germanEquivalent: parsed.germanEquivalent?.trim() || undefined,
        partOfSpeech: parsed.partOfSpeech?.trim() || "German Word",
        ipa: parsed.ipa?.trim() || undefined,
      };

      if (wordGlossCache.size >= MAX_GLOSS_CACHE) {
        const oldest = wordGlossCache.keys().next().value;
        if (oldest) wordGlossCache.delete(oldest);
      }
      wordGlossCache.set(cacheKey, normalized);
      res.json(normalized);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Word lookup failed.";
      console.error("Word gloss error:", message);
      sendGeminiError(res, err, "Word lookup failed.");
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.resolve(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`SprachWerk server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
