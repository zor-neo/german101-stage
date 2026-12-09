import { useCallback, useEffect, useRef, useState } from "react";
import { Volume2, Turtle, X } from "lucide-react";
import {
  isGermanWordCandidate,
  lookupGermanWordOnly,
  type WordGlossResult,
} from "../data/wordDictionary";
import { extractWordAtPoint, type ExtractedWordHit } from "../utils/caretWordHit";

interface GlobalWordInspectorProps {
  enabled: boolean;
  autoSpeak: boolean;
  onToggleAutoSpeak: () => void;
  onSpeakDe: (text: string, speed?: "normal" | "slow") => void;
}

interface ActiveLookupState {
  wordKey: string;
  word: string;
  contextSentence: string;
  explicitLang: "de" | "en" | null;
  rect: { left: number; right: number; top: number; bottom: number };
  mode: "hover" | "touch";
  gloss: WordGlossResult | null;
  isFetchingApi: boolean;
}

const API_CACHE_KEY = "sprachwerk_word_gloss_cache_v2";
const LEGACY_CACHE_KEY = "sprachwerk_word_gloss_cache_v1";
const MAX_LOCAL_API_CACHE = 300;
const MARGIN_CLEARANCE = 16;

function isPlaceholderGloss(meaning: string | undefined | null): boolean {
  if (!meaning) return true;
  const norm = meaning.trim().toLowerCase();
  return !norm || norm === "dictionary entry" || norm === "word meaning";
}

function loadStoredGlossCache(): Map<string, WordGlossResult> {
  const map = new Map<string, WordGlossResult>();
  if (typeof window === "undefined") return map;
  try {
    // Purge legacy v1 cache that may contain stale placeholder/English entries
    window.localStorage.removeItem(LEGACY_CACHE_KEY);
    const raw = window.localStorage.getItem(API_CACHE_KEY);
    if (!raw) return map;
    const parsed = JSON.parse(raw) as Record<string, WordGlossResult>;
    if (parsed && typeof parsed === "object") {
      for (const [k, v] of Object.entries(parsed)) {
        if (v && v.lang === "de" && !isPlaceholderGloss(v.englishMeaning)) {
          map.set(k, v);
        }
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return map;
}

function saveStoredGlossCache(map: Map<string, WordGlossResult>) {
  if (typeof window === "undefined") return;
  try {
    while (map.size > MAX_LOCAL_API_CACHE) {
      const oldest = map.keys().next().value;
      if (oldest) map.delete(oldest);
      else break;
    }
    const obj: Record<string, WordGlossResult> = {};
    for (const [k, v] of map.entries()) {
      obj[k] = v;
    }
    window.localStorage.setItem(API_CACHE_KEY, JSON.stringify(obj));
  } catch {
    // Ignore storage quota errors
  }
}

function setWordHighlight(range: Range | null) {
  if (typeof window === "undefined") return;
  const cssAny = (window as unknown as { CSS?: { highlights?: Map<string, unknown> } }).CSS;
  const HighlightCtor = (window as unknown as { Highlight?: new (...ranges: Range[]) => unknown })
    .Highlight;
  if (!cssAny?.highlights || !HighlightCtor) return;

  try {
    if (!range) {
      cssAny.highlights.delete("word-lookup");
    } else {
      cssAny.highlights.set("word-lookup", new HighlightCtor(range));
    }
  } catch {
    // Ignore unsupported browsers cleanly
  }
}

export function GlobalWordInspector({
  enabled,
  autoSpeak,
  onToggleAutoSpeak,
  onSpeakDe,
}: GlobalWordInspectorProps) {
  const [active, setActive] = useState<ActiveLookupState | null>(null);

  const apiCacheRef = useRef<Map<string, WordGlossResult> | null>(null);
  if (!apiCacheRef.current) {
    apiCacheRef.current = loadStoredGlossCache();
  }

  const pointerOverCardRef = useRef(false);
  const hoverDwellTimerRef = useRef<number | null>(null);
  const hoverHideTimerRef = useRef<number | null>(null);
  const apiDebounceTimerRef = useRef<number | null>(null);
  const apiAbortRef = useRef<AbortController | null>(null);
  const rafPendingRef = useRef<number | null>(null);
  const lastSpokenKeyRef = useRef<string | null>(null);
  const activeWordKeyRef = useRef<string | null>(null);

  const touchTimerRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number; target: EventTarget | null } | null>(null);
  const suppressClickUntilRef = useRef<number>(0);

  const clearTimers = useCallback(() => {
    if (hoverDwellTimerRef.current) {
      window.clearTimeout(hoverDwellTimerRef.current);
      hoverDwellTimerRef.current = null;
    }
    if (hoverHideTimerRef.current) {
      window.clearTimeout(hoverHideTimerRef.current);
      hoverHideTimerRef.current = null;
    }
    if (apiDebounceTimerRef.current) {
      window.clearTimeout(apiDebounceTimerRef.current);
      apiDebounceTimerRef.current = null;
    }
    if (apiAbortRef.current) {
      apiAbortRef.current.abort();
      apiAbortRef.current = null;
    }
  }, []);

  const dismissInspector = useCallback(() => {
    clearTimers();
    activeWordKeyRef.current = null;
    setWordHighlight(null);
    setActive(null);
  }, [clearTimers]);

  const speakGermanWord = useCallback(
    (word: string, gloss: WordGlossResult | null, speed: "normal" | "slow") => {
      onSpeakDe(gloss?.speakText ?? word, speed);
    },
    [onSpeakDe]
  );

  const openForHit = useCallback(
    (hit: ExtractedWordHit, mode: "hover" | "touch") => {
      // Strictly German-only gate
      if (!isGermanWordCandidate(hit.word, hit.contextSentence, hit.explicitLang)) {
        return;
      }

      const ctxSlice = hit.contextSentence.slice(0, 60).toLowerCase();
      const cacheKey = `${hit.word.toLowerCase()}::${hit.explicitLang ?? "auto"}::${ctxSlice}`;
      const wordKey = `${hit.word}::${Math.round(hit.rect.left)}::${Math.round(hit.rect.top)}`;

      if (activeWordKeyRef.current === wordKey && mode === "hover") {
        return;
      }
      activeWordKeyRef.current = wordKey;
      setWordHighlight(hit.range);

      const localHit = lookupGermanWordOnly(hit.word, hit.contextSentence, hit.explicitLang);
      const storedApiHit = localHit ? null : apiCacheRef.current?.get(cacheKey) ?? null;
      const resolved = localHit ?? storedApiHit;

      if (resolved) {
        setActive({
          wordKey,
          word: hit.word,
          contextSentence: hit.contextSentence,
          explicitLang: "de",
          rect: hit.rect,
          mode,
          gloss: resolved,
          isFetchingApi: false,
        });

        if (autoSpeak && lastSpokenKeyRef.current !== wordKey) {
          lastSpokenKeyRef.current = wordKey;
          speakGermanWord(hit.word, resolved, "normal");
        }
        return;
      }

      // Valid German word not yet in offline lexicon -> look up via /api/word-gloss
      setActive({
        wordKey,
        word: hit.word,
        contextSentence: hit.contextSentence,
        explicitLang: "de",
        rect: hit.rect,
        mode,
        gloss: null,
        isFetchingApi: true,
      });

      if (autoSpeak && lastSpokenKeyRef.current !== wordKey) {
        lastSpokenKeyRef.current = wordKey;
        speakGermanWord(hit.word, null, "normal");
      }

      if (apiDebounceTimerRef.current) {
        window.clearTimeout(apiDebounceTimerRef.current);
      }
      if (apiAbortRef.current) {
        apiAbortRef.current.abort();
      }

      apiDebounceTimerRef.current = window.setTimeout(async () => {
        const controller = new AbortController();
        apiAbortRef.current = controller;

        try {
          const res = await fetch("/api/word-gloss", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              word: hit.word,
              contextSentence: hit.contextSentence,
            }),
            signal: controller.signal,
          });

          if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
          }

          const data = (await res.json()) as {
            word?: string;
            detectedLang?: "de" | "en";
            englishMeaning?: string;
            partOfSpeech?: string;
            ipa?: string;
          };

          if (isPlaceholderGloss(data.englishMeaning)) {
            throw new Error("Incomplete gloss response");
          }

          if (data.detectedLang === "en" && hit.explicitLang !== "de") {
            dismissInspector();
            return;
          }

          const glossResult: WordGlossResult = {
            word: hit.word,
            lang: "de",
            englishMeaning: data.englishMeaning!.trim(),
            posOrGender: data.partOfSpeech || "German Word",
            ipa: data.ipa || undefined,
            speakText: hit.word,
            speakLang: "de",
            source: "api",
          };

          if (apiCacheRef.current) {
            apiCacheRef.current.set(cacheKey, glossResult);
            saveStoredGlossCache(apiCacheRef.current);
          }

          setActive((prev) =>
            prev && prev.wordKey === wordKey
              ? { ...prev, gloss: glossResult, isFetchingApi: false }
              : prev
          );
        } catch (err: unknown) {
          if (err instanceof DOMException && err.name === "AbortError") return;
          // Honest fallback message without "Dictionary entry" placeholder
          const fallbackGloss: WordGlossResult = {
            word: hit.word,
            lang: "de",
            englishMeaning: "German study word — tap Listen to hear High German pronunciation.",
            posOrGender: "German",
            speakText: hit.word,
            speakLang: "de",
            source: "local",
          };
          setActive((prev) =>
            prev && prev.wordKey === wordKey
              ? { ...prev, gloss: fallbackGloss, isFetchingApi: false }
              : prev
          );
        }
      }, mode === "touch" ? 40 : 140);
    },
    [autoSpeak, dismissInspector, speakGermanWord]
  );

  useEffect(() => {
    if (!enabled) {
      dismissInspector();
    }
  }, [enabled, dismissInspector]);

  useEffect(() => {
    if (!enabled) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (Date.now() < suppressClickUntilRef.current) return;

      const target = e.target as Element | null;
      if (target?.closest("[data-word-inspector]")) {
        pointerOverCardRef.current = true;
        if (hoverHideTimerRef.current) {
          window.clearTimeout(hoverHideTimerRef.current);
          hoverHideTimerRef.current = null;
        }
        return;
      }
      pointerOverCardRef.current = false;

      if (target?.closest("[data-note-ui]")) {
        return;
      }

      if (rafPendingRef.current !== null) return;
      const clientX = e.clientX;
      const clientY = e.clientY;
      const evtTarget = e.target;

      rafPendingRef.current = window.requestAnimationFrame(() => {
        rafPendingRef.current = null;
        const hit = extractWordAtPoint(clientX, clientY, evtTarget);
        const isValidGermanHit =
          hit !== null && isGermanWordCandidate(hit.word, hit.contextSentence, hit.explicitLang);

        if (hit && isValidGermanHit) {
          if (hoverHideTimerRef.current) {
            window.clearTimeout(hoverHideTimerRef.current);
            hoverHideTimerRef.current = null;
          }
          const candidateKey = `${hit.word}::${Math.round(hit.rect.left)}::${Math.round(hit.rect.top)}`;
          if (activeWordKeyRef.current === candidateKey) return;

          if (hoverDwellTimerRef.current) {
            window.clearTimeout(hoverDwellTimerRef.current);
          }
          hoverDwellTimerRef.current = window.setTimeout(() => {
            openForHit(hit, "hover");
          }, 80);
        } else {
          if (hoverDwellTimerRef.current) {
            window.clearTimeout(hoverDwellTimerRef.current);
            hoverDwellTimerRef.current = null;
          }
          if (activeWordKeyRef.current && !hoverHideTimerRef.current) {
            hoverHideTimerRef.current = window.setTimeout(() => {
              if (!pointerOverCardRef.current) {
                setActive((prev) => {
                  if (prev?.mode === "touch") return prev;
                  activeWordKeyRef.current = null;
                  setWordHighlight(null);
                  return null;
                });
              }
            }, 220);
          }
        }
      });
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const touch = e.touches[0];
      const target = e.target;

      if (target instanceof Element && target.closest("[data-word-inspector], [data-note-ui]")) {
        return;
      }

      if (touchTimerRef.current) {
        window.clearTimeout(touchTimerRef.current);
      }

      touchStartRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        target,
      };

      touchTimerRef.current = window.setTimeout(() => {
        touchTimerRef.current = null;
        const start = touchStartRef.current;
        if (!start) return;

        const hit = extractWordAtPoint(start.x, start.y, start.target);
        if (hit && isGermanWordCandidate(hit.word, hit.contextSentence, hit.explicitLang)) {
          suppressClickUntilRef.current = Date.now() + 550;
          try {
            navigator.vibrate?.(12);
          } catch {
            // Ignore vibration unsupported
          }
          openForHit(hit, "touch");
        }
      }, 390);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!touchTimerRef.current || !touchStartRef.current || e.touches.length !== 1) return;
      const touch = e.touches[0];
      const dx = touch.clientX - touchStartRef.current.x;
      const dy = touch.clientY - touchStartRef.current.y;
      if (Math.hypot(dx, dy) > 10) {
        window.clearTimeout(touchTimerRef.current);
        touchTimerRef.current = null;
        touchStartRef.current = null;
      }
    };

    const handleTouchEnd = () => {
      if (touchTimerRef.current) {
        window.clearTimeout(touchTimerRef.current);
        touchTimerRef.current = null;
      }
      touchStartRef.current = null;
    };

    const handleClickCapture = (e: MouseEvent) => {
      if (Date.now() < suppressClickUntilRef.current) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      const target = e.target as Element | null;
      if (!target?.closest("[data-word-inspector]")) {
        setActive((prev) => {
          if (prev?.mode === "touch") {
            activeWordKeyRef.current = null;
            setWordHighlight(null);
            return null;
          }
          return prev;
        });
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        dismissInspector();
      }
    };

    const handleScroll = () => {
      setActive((prev) => {
        if (!prev || prev.mode === "touch") return prev;
        activeWordKeyRef.current = null;
        setWordHighlight(null);
        return null;
      });
    };

    document.addEventListener("mousemove", handleMouseMove, { passive: true });
    document.addEventListener("touchstart", handleTouchStart, { passive: true });
    document.addEventListener("touchmove", handleTouchMove, { passive: true });
    document.addEventListener("touchend", handleTouchEnd, { passive: true });
    document.addEventListener("touchcancel", handleTouchEnd, { passive: true });
    document.addEventListener("click", handleClickCapture, true);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("touchstart", handleTouchStart);
      document.removeEventListener("touchmove", handleTouchMove);
      document.removeEventListener("touchend", handleTouchEnd);
      document.removeEventListener("touchcancel", handleTouchEnd);
      document.removeEventListener("click", handleClickCapture, true);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleScroll);
      if (rafPendingRef.current !== null) {
        window.cancelAnimationFrame(rafPendingRef.current);
      }
      if (touchTimerRef.current) {
        window.clearTimeout(touchTimerRef.current);
      }
      clearTimers();
      setWordHighlight(null);
    };
  }, [enabled, openForHit, dismissInspector, clearTimers]);

  if (!enabled || !active) return null;

  const isTouchCard = active.mode === "touch";

  // Same floating desktop / bottom mobile card positioning, with generous 16px clear margin
  const cardWidth = 320;
  const viewportWidth = typeof window !== "undefined" ? window.innerWidth : 1200;
  const viewportHeight = typeof window !== "undefined" ? window.innerHeight : 800;
  const left = Math.max(
    MARGIN_CLEARANCE,
    Math.min(
      active.rect.left + (active.rect.right - active.rect.left) / 2 - cardWidth / 2,
      viewportWidth - cardWidth - MARGIN_CLEARANCE
    )
  );
  const placeBelow = active.rect.top < 210 && active.rect.bottom + 205 < viewportHeight;
  const top = placeBelow
    ? active.rect.bottom + MARGIN_CLEARANCE
    : Math.max(MARGIN_CLEARANCE, active.rect.top - MARGIN_CLEARANCE);

  return (
    <div
      data-word-inspector="true"
      role="dialog"
      aria-label={`German word meaning and speech for ${active.word}`}
      onMouseEnter={() => {
        pointerOverCardRef.current = true;
        if (hoverHideTimerRef.current) {
          window.clearTimeout(hoverHideTimerRef.current);
          hoverHideTimerRef.current = null;
        }
      }}
      onMouseLeave={() => {
        pointerOverCardRef.current = false;
        if (active.mode === "hover") {
          hoverHideTimerRef.current = window.setTimeout(() => {
            if (!pointerOverCardRef.current) {
              dismissInspector();
            }
          }, 180);
        }
      }}
      style={
        isTouchCard
          ? undefined
          : {
              position: "fixed",
              left: `${left}px`,
              top: `${top}px`,
              width: `${cardWidth}px`,
              maxWidth: "calc(100vw - 32px)",
              transform: placeBelow ? "none" : "translateY(-100%)",
            }
      }
      className={
        isTouchCard
          ? "fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[360px] z-50 bg-white border border-[#CBD5E1] rounded-xl shadow-xl p-4 space-y-3"
          : "z-50 bg-white border border-[#CBD5E1] rounded-xl shadow-xl p-4 space-y-3"
      }
    >
      {/* Header Row: German Word + Unboxed Metadata + Close */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-base font-semibold text-[#0F172A] break-words">
              {active.word}
            </span>
            {active.gloss?.ipa && (
              <span className="text-xs font-mono text-[#64748B]">{active.gloss.ipa}</span>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[#475569]">
            <span className="font-medium text-[#1D4ED8]">German</span>
            <span aria-hidden="true">·</span>
            <span>{active.gloss?.posOrGender ?? (active.isFetchingApi ? "Looking up..." : "A1.1 Word")}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={dismissInspector}
          aria-label="Close word meaning"
          className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* English Meaning */}
      <div className="pt-2.5 border-t border-[#F1F5F9]">
        <p className="text-sm text-[#0F172A] leading-relaxed">
          {active.gloss?.englishMeaning ??
            (active.isFetchingApi ? "Looking up English meaning..." : "Tap Listen to hear High German.")}
        </p>
      </div>

      {/* Speech Speaker Controls */}
      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <button
          type="button"
          onClick={() => speakGermanWord(active.word, active.gloss, "normal")}
          className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-medium hover:bg-[#1E293B] transition-colors whitespace-nowrap cursor-pointer"
        >
          <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Speak (DE)</span>
        </button>

        <button
          type="button"
          onClick={() => speakGermanWord(active.word, active.gloss, "slow")}
          className="min-h-[38px] inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] text-xs font-medium hover:bg-[#F1F5F9] transition-colors whitespace-nowrap cursor-pointer"
        >
          <Turtle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>0.75x</span>
        </button>
      </div>

      {/* Auto-speak on hover/hold toggle */}
      <div className="flex items-center justify-between pt-2 border-t border-[#F1F5F9] text-[11px] text-[#64748B]">
        <span>{isTouchCard ? "Hold any German word" : "Hover any German word"}</span>
        <button
          type="button"
          onClick={onToggleAutoSpeak}
          className={`font-medium transition-colors cursor-pointer ${
            autoSpeak ? "text-[#1D4ED8]" : "text-[#475569] hover:text-[#0F172A]"
          }`}
        >
          Auto-speak: {autoSpeak ? "On" : "Off"}
        </button>
      </div>
    </div>
  );
}
