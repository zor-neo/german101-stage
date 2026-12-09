import { useCallback, useEffect, useState } from "react";
import type { LearnerProgress } from "../types/curriculum";

const STORAGE_KEY = "sprachwerk_a1_progress_v1";

function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

const DEFAULT_PROGRESS: LearnerProgress = {
  activeLevel: "A1.1",
  completedUnitIds: [],
  completedExerciseIds: [],
  masteredWordIds: [],
  pronunciationScores: {},
  audioEngine: "gemini",
  playbackSpeed: "normal",
  voiceName: "Kore",
  wordLookupEnabled: true,
  wordLookupAutoSpeak: false,
  streakDays: 1,
  lastActiveDate: getTodayDateString(),
};

function normalizeAudioEngine(raw: unknown): LearnerProgress["audioEngine"] {
  if (raw === "local_piper" || raw === "gemini" || raw === "browser") {
    return raw;
  }
  if (raw === "hybrid") {
    return "gemini";
  }
  return DEFAULT_PROGRESS.audioEngine;
}

function loadInitialProgress(): LearnerProgress {
  if (typeof window === "undefined") return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<LearnerProgress> & { audioEngine?: unknown };
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      audioEngine: normalizeAudioEngine(parsed.audioEngine),
      wordLookupEnabled: typeof parsed.wordLookupEnabled === "boolean" ? parsed.wordLookupEnabled : true,
      wordLookupAutoSpeak: typeof parsed.wordLookupAutoSpeak === "boolean" ? parsed.wordLookupAutoSpeak : false,
      completedUnitIds: Array.isArray(parsed.completedUnitIds) ? parsed.completedUnitIds : [],
      completedExerciseIds: Array.isArray(parsed.completedExerciseIds) ? parsed.completedExerciseIds : [],
      masteredWordIds: Array.isArray(parsed.masteredWordIds) ? parsed.masteredWordIds : [],
      pronunciationScores:
        parsed.pronunciationScores && typeof parsed.pronunciationScores === "object"
          ? parsed.pronunciationScores
          : {},
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function useLearnerProgress() {
  const [progress, setProgress] = useState<LearnerProgress>(loadInitialProgress);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [progress]);

  const touchActivity = useCallback((prev: LearnerProgress): Pick<LearnerProgress, "streakDays" | "lastActiveDate"> => {
    const today = getTodayDateString();
    if (prev.lastActiveDate === today) {
      return { streakDays: prev.streakDays, lastActiveDate: today };
    }
    const prevDate = new Date(prev.lastActiveDate);
    const currDate = new Date(today);
    const diffDays = Math.round((currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
    return {
      streakDays: diffDays === 1 ? prev.streakDays + 1 : 1,
      lastActiveDate: today,
    };
  }, []);

  const markExerciseComplete = useCallback(
    (exerciseId: string) => {
      setProgress((prev) => {
        if (prev.completedExerciseIds.includes(exerciseId)) return prev;
        return {
          ...prev,
          ...touchActivity(prev),
          completedExerciseIds: [...prev.completedExerciseIds, exerciseId],
        };
      });
    },
    [touchActivity]
  );

  const toggleUnitComplete = useCallback(
    (unitId: string) => {
      setProgress((prev) => {
        const exists = prev.completedUnitIds.includes(unitId);
        return {
          ...prev,
          ...touchActivity(prev),
          completedUnitIds: exists
            ? prev.completedUnitIds.filter((id) => id !== unitId)
            : [...prev.completedUnitIds, unitId],
        };
      });
    },
    [touchActivity]
  );

  const toggleMasteredWord = useCallback(
    (wordId: string) => {
      setProgress((prev) => {
        const exists = prev.masteredWordIds.includes(wordId);
        return {
          ...prev,
          ...touchActivity(prev),
          masteredWordIds: exists
            ? prev.masteredWordIds.filter((id) => id !== wordId)
            : [...prev.masteredWordIds, wordId],
        };
      });
    },
    [touchActivity]
  );

  const recordPronunciationScore = useCallback(
    (phraseId: string, score: number) => {
      setProgress((prev) => {
        const existing = prev.pronunciationScores[phraseId];
        return {
          ...prev,
          ...touchActivity(prev),
          pronunciationScores: {
            ...prev.pronunciationScores,
            [phraseId]: {
              bestScore: existing ? Math.max(existing.bestScore, score) : score,
              attempts: (existing?.attempts ?? 0) + 1,
              lastPracticedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    [touchActivity]
  );

  const updateAudioSettings = useCallback(
    (
      patch: Partial<
        Pick<
          LearnerProgress,
          "audioEngine" | "playbackSpeed" | "voiceName" | "wordLookupEnabled" | "wordLookupAutoSpeak"
        >
      >
    ) => {
      setProgress((prev) => ({ ...prev, ...patch }));
    },
    []
  );

  const exportProgressJson = useCallback(() => {
    return JSON.stringify(progress, null, 2);
  }, [progress]);

  const importProgressJson = useCallback((jsonText: string): boolean => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<LearnerProgress>;
      if (!parsed || typeof parsed !== "object") return false;
      setProgress({
        ...DEFAULT_PROGRESS,
        ...parsed,
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetProgress = useCallback(() => {
    setProgress(DEFAULT_PROGRESS);
  }, []);

  return {
    progress,
    markExerciseComplete,
    toggleUnitComplete,
    toggleMasteredWord,
    recordPronunciationScore,
    updateAudioSettings,
    exportProgressJson,
    importProgressJson,
    resetProgress,
  };
}
