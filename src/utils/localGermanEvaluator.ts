import type { SpeechEvaluationResult } from "../types/curriculum";

function stripPunctuation(token: string): string {
  return token
    .toLowerCase()
    .replace(/[.,?!„“"':;()\-]/g, "")
    .trim();
}

function foldUmlauts(word: string): string {
  return word
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss");
}

function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;
  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function extractTargetPhonemeHints(
  targetDe: string,
  hasNonAccurate: boolean
): Array<{ sound: string; tip: string }> {
  const lower = targetDe.toLowerCase();
  const hints: Array<{ sound: string; tip: string }> = [];

  if (lower.includes("ü")) {
    hints.push({
      sound: "ü [yː / ʏ]",
      tip: "Shape lips in a tight 'o' circle while holding your tongue forward as if saying 'ee'.",
    });
  }
  if (lower.includes("ö")) {
    hints.push({
      sound: "ö [øː / œ]",
      tip: "Keep lips rounded while placing your tongue forward at the 'eh' position.",
    });
  }
  if (lower.includes("ä")) {
    hints.push({
      sound: "ä [ɛː / ɛ]",
      tip: "Open your mouth cleanly like 'eh' in bed without gliding into a diphthong.",
    });
  }
  if (lower.includes("ich") || lower.includes("äch") || lower.includes("öch") || lower.includes("üch")) {
    hints.push({
      sound: "ch (ich-Laut) [ç]",
      tip: "Raise the middle of the tongue near the hard palate for a soft hiss—never a hard 'k'.",
    });
  } else if (lower.includes("ch")) {
    hints.push({
      sound: "ch (ach-Laut) [x]",
      tip: "After a, o, u, au, pull the back of your tongue up gently for a warm fricative.",
    });
  }
  if (lower.includes("sch") || /(^|\s)(st|sp)/.test(lower)) {
    hints.push({
      sound: "sch / st- / sp- [ʃ]",
      tip: "Round lips forward for a crisp 'sh' sound; word-initial st and sp start with 'sh'.",
    });
  }
  if (lower.includes("ei")) {
    hints.push({
      sound: "ei [aɪ]",
      tip: "Pronounce German 'ei' cleanly like 'eye' in English, not 'ee'.",
    });
  }
  if (lower.includes("ie")) {
    hints.push({
      sound: "ie [iː]",
      tip: "Hold a steady, tense long 'ee' sound on 'ie' (unlike English 'pie').",
    });
  }
  if (hints.length === 0 || hasNonAccurate) {
    if (lower.includes("z") || lower.includes("ß")) {
      hints.push({
        sound: "z / ß",
        tip: "German 'z' always sounds sharp like 'ts' in cats; 'ß' is always a voiceless 'ss'.",
      });
    }
  }

  return hints.slice(0, 3);
}

/**
 * Computes deterministic German word-match & phoneme coaching from a verified Whisper/STT transcript.
 * Used as instant offline fallback whenever cloud Gemini coaching is unavailable.
 */
export function evaluateGermanLocally(
  targetDe: string,
  transcript: string,
  targetIpa?: string
): SpeechEvaluationResult {
  const targetRawWords = targetDe.split(/\s+/).filter(Boolean);
  const spokenNormalized = transcript
    .split(/\s+/)
    .map(stripPunctuation)
    .filter(Boolean);

  let totalWeight = 0;
  const wordFeedback = targetRawWords.map((rawWord) => {
    const cleanTarget = stripPunctuation(rawWord);
    if (!cleanTarget) {
      return { word: rawWord, status: "accurate" as const, note: "Punctuation" };
    }

    if (spokenNormalized.includes(cleanTarget)) {
      totalWeight += 1;
      return {
        word: rawWord,
        status: "accurate" as const,
        note: "Clear German word match.",
      };
    }

    const foldedTarget = foldUmlauts(cleanTarget);
    const matchedFolded = spokenNormalized.some(
      (sw) => foldUmlauts(sw) === foldedTarget || editDistance(sw, cleanTarget) <= 2
    );

    if (matchedFolded) {
      totalWeight += 0.65;
      return {
        word: rawWord,
        status: "close" as const,
        note: "Recognized closely—sharpen vowel quality or final consonant.",
      };
    }

    return {
      word: rawWord,
      status: "needs_work" as const,
      note: "Not clearly detected—slow down and stress the key syllable.",
    };
  });

  const overallScore =
    targetRawWords.length > 0
      ? Math.round((totalWeight / targetRawWords.length) * 100)
      : 0;

  const hasNonAccurate = wordFeedback.some((wf) => wf.status !== "accurate");
  const phonemeInsights = extractTargetPhonemeHints(targetDe, hasNonAccurate);

  const claritySummary = !transcript.trim()
    ? "No German speech was detected clearly. Move closer to the microphone and pronounce each syllable steadily."
    : overallScore >= 85
    ? "Local Whisper recognized your German clearly with natural word separation."
    : overallScore >= 60
    ? "Most words came through cleanly; refine highlighted vowels and consonant endings."
    : "Several target words were missed. Listen once at 0.75x slow speed and try again word by word.";

  const needsWorkWord = wordFeedback.find((w) => w.status === "needs_work")?.word;
  const closeWord = wordFeedback.find((w) => w.status === "close")?.word;
  const nextStep = needsWorkWord
    ? `Tap "${needsWorkWord}" to hear it isolated, then repeat the full phrase steadily.`
    : closeWord
    ? `Focus on crisp vowel length in "${closeWord}"${targetIpa ? ` (${targetIpa})` : ""}.`
    : "Great A1.1 clarity—try speaking at full conversational pace or move to the next phrase.";

  return {
    overallScore,
    transcribedText: transcript.trim(),
    claritySummary,
    wordFeedback,
    phonemeInsights,
    nextStep,
  };
}
