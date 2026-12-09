import { useState } from "react";
import { Check, Volume2, ArrowRight, ArrowLeft, BookOpen, CheckCircle2 } from "lucide-react";
import type { LearnerProgress, PhraseItem, UnitModule } from "../types/curriculum";
import { PhraseInteractiveCard } from "./PhraseInteractiveCard";

interface CurriculumViewProps {
  units: UnitModule[];
  lexiconCount: number;
  selectedUnitId: string;
  onSelectUnit: (unitId: string) => void;
  progress: LearnerProgress;
  activeText: string | null;
  isLoadingAudio: boolean;
  onSpeak: (text: string, speed?: "normal" | "slow") => void;
  onPracticePhrase: (phrase: PhraseItem) => void;
  onCompleteExercise: (exerciseId: string) => void;
  onToggleUnitComplete: (unitId: string) => void;
  onOpenGrammarLab: () => void;
  onOpenVocabulary: () => void;
  onOpenPronunciation: () => void;
}

export function CurriculumView({
  units,
  lexiconCount,
  selectedUnitId,
  onSelectUnit,
  progress,
  activeText,
  isLoadingAudio,
  onSpeak,
  onPracticePhrase,
  onCompleteExercise,
  onToggleUnitComplete,
  onOpenGrammarLab,
  onOpenVocabulary,
  onOpenPronunciation,
}: CurriculumViewProps) {
  const activeUnitIndex = Math.max(
    0,
    units.findIndex((u) => u.id === selectedUnitId)
  );
  const activeUnit = units[activeUnitIndex] ?? units[0];
  const prevUnit = activeUnitIndex > 0 ? units[activeUnitIndex - 1] : null;
  const nextUnit = activeUnitIndex < units.length - 1 ? units[activeUnitIndex + 1] : null;

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const totalExercises = units.reduce((acc, u) => acc + u.exercises.length, 0);
  const practicedPhrasesCount = Object.keys(progress.pronunciationScores).length;
  const isUnitDone = progress.completedUnitIds.includes(activeUnit.id);

  const switchUnit = (unitId: string) => {
    onSelectUnit(unitId);
    const el = document.getElementById("unit-lesson-workspace");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="space-y-10" data-view-root="curriculum">
      {/* Editorial Hero Split */}
      <section
        data-note-anchor="curriculum-hero"
        data-anchor-label="Curriculum Overview"
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch"
      >
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
              <span>CEFR Foundation</span>
              <span aria-hidden="true">·</span>
              <span>Level A1.1 Active</span>
              <span aria-hidden="true">·</span>
              <span>{units.length} Guided Units</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight text-[#0F172A] leading-[1.15] text-balance max-w-2xl">
              Master German pronunciation, articles, and sentence structure from day one.
            </h1>

            <p className="text-base text-[#475569] leading-relaxed max-w-xl">
              Click any German word or sentence to hear authentic High German articulation, test your own speaking in real time, and see clearly how der, die, das, and the V2 verb rule fit together.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-3 pt-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById("unit-lesson-workspace");
                el?.scrollIntoView({ behavior: "smooth" });
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-medium hover:bg-[#1E293B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Study Unit {activeUnit.number}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenGrammarLab}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border border-[#E2E8F0] bg-white text-[#0F172A] text-sm font-medium hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Open Grammar &amp; V2 Lab</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden min-h-[260px]">
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/hero_berlin_studio_1796448384043.jpg"
              alt="Sunlit German study notebook and espresso on a clean oak desk in Berlin"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full lg:h-full object-cover"
            />
          ) : (
            <div className="w-full h-full min-h-[260px] bg-[#F1F5F9] flex flex-col items-center justify-center p-6 text-center gap-2">
              <BookOpen className="w-8 h-8 text-[#1D4ED8]" aria-hidden="true" />
              <p className="text-sm font-medium text-[#0F172A]">SprachWerk Berlin Studio</p>
              <p className="text-xs text-[#475569]">CEFR A1.1 Structured Course</p>
            </div>
          )}
        </div>
      </section>

      {/* Full-Width 4-Column Interactive Progress Strip */}
      <section aria-label="A1.1 Study Progress" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => document.getElementById("unit-selector-path")?.scrollIntoView({ behavior: "smooth" })}
          className="text-left bg-white border border-[#E2E8F0] hover:border-[#94A3B8] rounded-xl p-5 transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#475569]">A1.1 Units Completed</p>
          <p className="mt-1 text-2xl font-semibold text-[#0F172A] font-mono tabular-nums">
            {progress.completedUnitIds.length} / {units.length}
          </p>
        </button>

        <button
          type="button"
          onClick={() => document.getElementById("unit-quick-check")?.scrollIntoView({ behavior: "smooth" })}
          className="text-left bg-white border border-[#E2E8F0] hover:border-[#94A3B8] rounded-xl p-5 transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#475569]">Grammar Checks Solved</p>
          <p className="mt-1 text-2xl font-semibold text-[#0F172A] font-mono tabular-nums">
            {progress.completedExerciseIds.length} / {totalExercises}
          </p>
        </button>

        <button
          type="button"
          onClick={onOpenPronunciation}
          className="text-left bg-white border border-[#E2E8F0] hover:border-[#94A3B8] rounded-xl p-5 transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#475569]">Phrases Spoken</p>
          <p className="mt-1 text-2xl font-semibold text-[#0F172A] font-mono tabular-nums">
            {practicedPhrasesCount}
          </p>
        </button>

        <button
          type="button"
          onClick={onOpenVocabulary}
          className="text-left bg-white border border-[#E2E8F0] hover:border-[#94A3B8] rounded-xl p-5 transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#475569]">Vocabulary Mastered</p>
          <p className="mt-1 text-2xl font-semibold text-[#0F172A] font-mono tabular-nums">
            {progress.masteredWordIds.length} / {lexiconCount}
          </p>
        </button>
      </section>

      {/* Unit Selector Path */}
      <section
        id="unit-selector-path"
        data-note-anchor="curriculum-path"
        data-anchor-label="A1.1 Guided Curriculum"
        aria-label="A1.1 Curriculum Path"
        className="space-y-4"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 className="text-xl font-semibold text-[#0F172A]">A1.1 Guided Curriculum</h2>
          <p className="text-xs text-[#475569]">
            Modular syllabus · A1.2 &amp; A2.1 modules expand cleanly onto this path
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {units.map((unit) => {
            const isSelected = unit.id === activeUnit.id;
            const completed = progress.completedUnitIds.includes(unit.id);
            return (
              <button
                key={unit.id}
                type="button"
                onClick={() => onSelectUnit(unit.id)}
                className={`text-left rounded-xl p-5 border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  isSelected
                    ? "bg-[#0F172A] text-white border-[#0F172A]"
                    : "bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#94A3B8]"
                }`}
              >
                <div className="space-y-2">
                  <div className={`flex items-center justify-between text-xs ${isSelected ? "text-[#CBD5E1]" : "text-[#475569]"}`}>
                    <span className="font-mono tabular-nums">Unit {unit.number}</span>
                    <span>{completed ? "Completed" : `${unit.estimatedMinutes} min`}</span>
                  </div>
                  <h3 className="text-base font-semibold leading-snug" data-lang="de">{unit.titleDe}</h3>
                  <p className={`text-xs ${isSelected ? "text-[#CBD5E1]" : "text-[#475569]"}`}>
                    {unit.titleEn}
                  </p>
                </div>
                <p className={`text-xs pt-2 border-t ${isSelected ? "border-white/15 text-[#93C5FD]" : "border-[#F1F5F9] text-[#1D4ED8]"}`}>
                  {unit.grammarFocus}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Unit Workspace */}
      <section
        id="unit-lesson-workspace"
        data-note-anchor={`curriculum-unit-${activeUnit.id}`}
        data-anchor-label={`Unit ${activeUnit.number}: ${activeUnit.titleDe}`}
        className="space-y-8 pt-2"
      >
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 flex flex-wrap items-start justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
              <span className="font-mono tabular-nums">Unit {activeUnit.number}</span>
              <span aria-hidden="true">·</span>
              <span>{activeUnit.grammarFocus}</span>
              <span aria-hidden="true">·</span>
              <span>{activeUnit.phoneticFocus}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#0F172A]">
              <span data-lang="de">{activeUnit.titleDe}</span> — {activeUnit.titleEn}
            </h2>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">{activeUnit.subtitle}</p>
          </div>

          <button
            type="button"
            onClick={() => onToggleUnitComplete(activeUnit.id)}
            className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isUnitDone
                ? "bg-[#ECFDF5] border-[#059669]/30 text-[#047857]"
                : "bg-white border-[#E2E8F0] text-[#0F172A] hover:bg-[#F8FAFC]"
            }`}
          >
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            <span>{isUnitDone ? "Unit Completed" : "Mark Unit Complete"}</span>
          </button>
        </div>

        {/* Grammar Concepts */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-[#0F172A]">Core Grammar Picture</h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {activeUnit.grammarPoints.map((point) => (
              <div key={point.id} className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
                <div>
                  <h4 className="text-base font-semibold text-[#0F172A]">{point.title}</h4>
                  <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">{point.summary}</p>
                </div>

                <div className="pt-3 border-t border-[#E2E8F0] space-y-2.5">
                  {point.examples.map((ex, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-3 py-1">
                      <div>
                        <p className="text-sm font-semibold text-[#0F172A]" data-lang="de">{ex.de}</p>
                        <p className="text-xs text-[#475569]">
                          {ex.en} · Focus: <span className="font-mono text-[#1D4ED8]" data-lang="de">{ex.highlight}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSpeak(ex.de)}
                        aria-label={`Listen to ${ex.de}`}
                        className="p-2 rounded-lg border border-[#E2E8F0] text-[#0F172A] hover:bg-[#F8FAFC] transition-colors shrink-0 cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Unit Cultural Highlight for Café Unit */}
        {activeUnit.coverImage && activeUnit.id === "a1-1-unit-4" && (
          <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
            <div className="md:col-span-5 min-h-[200px]">
              <img
                src={activeUnit.coverImage}
                alt="German café scene with coffee, pretzel, and study notebook"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="md:col-span-7 p-6 flex flex-col justify-center gap-3">
              <p className="text-xs text-[#475569]">Real-World Café Context</p>
              <h4 className="text-lg font-semibold text-[#0F172A]">Ordering with Accusative Confidence</h4>
              <p className="text-sm text-[#475569] leading-relaxed">
                Notice how <span className="font-semibold text-[#0284C7]" data-lang="de">der Kaffee (M)</span> shifts to{" "}
                <span className="font-semibold text-[#0284C7]" data-lang="de">einen Kaffee</span> after{" "}
                <span className="font-mono text-[#0F172A]" data-lang="de">Ich möchte</span>, while{" "}
                <span className="font-semibold text-[#DC2626]" data-lang="de">eine Brezel (F)</span> and{" "}
                <span className="font-semibold text-[#059669]" data-lang="de">ein Wasser (N)</span> stay unchanged.
              </p>
            </div>
          </div>
        )}

        {/* Interactive Phrases */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-lg font-semibold text-[#0F172A]">Interactive Phrases &amp; Word Audio</h3>
            <p className="text-xs text-[#475569]">Click any individual word for isolated sound and grammar role</p>
          </div>
          <div className="space-y-4">
            {activeUnit.phrases.map((phrase) => (
              <PhraseInteractiveCard
                key={phrase.id}
                phrase={phrase}
                activeText={activeText}
                isLoadingAudio={isLoadingAudio}
                bestScore={progress.pronunciationScores[phrase.id]?.bestScore}
                onSpeak={(text, speed) => onSpeak(text, speed)}
                onPracticeSpeak={onPracticePhrase}
              />
            ))}
          </div>
        </div>

        {/* Unit Comprehension Exercises */}
        <div
          id="unit-quick-check"
          data-note-anchor={`curriculum-check-${activeUnit.id}`}
          data-anchor-label={`Unit ${activeUnit.number} Quick Check`}
          className="space-y-4"
        >
          <h3 className="text-lg font-semibold text-[#0F172A]">Quick Check</h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {activeUnit.exercises.map((exercise) => {
              const selected = answers[exercise.id];
              const isCorrect = selected === exercise.correctAnswer;
              const isSaved = progress.completedExerciseIds.includes(exercise.id);

              return (
                <div key={exercise.id} className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-[#0F172A]">{exercise.prompt}</p>
                    {isSaved && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#047857] shrink-0">
                        <Check className="w-3.5 h-3.5" />
                        <span>Solved</span>
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {exercise.options.map((opt) => {
                      const active = selected === opt;
                      let btnStyle = "bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A] hover:border-[#94A3B8]";
                      if (active) {
                        btnStyle =
                          opt === exercise.correctAnswer
                            ? "bg-[#ECFDF5] border-[#059669] text-[#047857]"
                            : "bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C]";
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setAnswers((prev) => ({ ...prev, [exercise.id]: opt }));
                            if (opt === exercise.correctAnswer) {
                              onCompleteExercise(exercise.id);
                            }
                          }}
                          className={`w-full px-3.5 py-2.5 rounded-lg border text-sm font-medium text-center leading-snug flex items-center justify-center transition-colors cursor-pointer ${btnStyle}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {selected && (
                    <div
                      className={`pt-3 border-t text-xs leading-relaxed ${
                        isCorrect
                          ? "border-[#D1FAE5] text-[#047857]"
                          : "border-[#FEE2E2] text-[#B91C1C]"
                      }`}
                    >
                      <span className="font-semibold">
                        {isCorrect ? "Correct: " : "Not quite: "}
                      </span>
                      {exercise.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Unit Navigation Bar */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
          <button
            type="button"
            disabled={!prevUnit}
            onClick={() => prevUnit && switchUnit(prevUnit.id)}
            className="w-full inline-flex items-center justify-center sm:justify-start gap-2 px-4 py-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {prevUnit ? `Prev: Unit ${prevUnit.number}` : "Start of A1.1"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onToggleUnitComplete(activeUnit.id)}
            className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
              isUnitDone
                ? "bg-[#ECFDF5] border-[#059669]/30 text-[#047857]"
                : "bg-white border-[#CBD5E1] text-[#0F172A] hover:bg-[#F8FAFC]"
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isUnitDone ? "Unit Completed" : "Mark Unit Complete"}</span>
          </button>

          <button
            type="button"
            disabled={!nextUnit}
            onClick={() => nextUnit && switchUnit(nextUnit.id)}
            className="w-full inline-flex items-center justify-center sm:justify-end gap-2 px-4 py-2.5 rounded-lg bg-[#0F172A] text-white text-xs font-medium hover:bg-[#1E293B] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <span className="truncate">
              {nextUnit ? `Next: Unit ${nextUnit.number}` : "All Units Viewed"}
            </span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
