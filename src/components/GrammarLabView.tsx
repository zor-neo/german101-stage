import { useMemo, useState } from "react";
import { Volume2, ArrowLeftRight, CheckCircle2, AlertCircle, Sparkles, Clock } from "lucide-react";
import type { GrammarCheckResult, LexiconEntry, VerbConjugationEntry } from "../types/curriculum";
import {
  ARTICLE_GENDER_RULES,
  CLOCK_TIMES,
  COLOR_PALETTE_VOCAB,
  GERMAN_NUMBERS_CARDS,
  OPPOSITE_ADJECTIVES,
  POSSESSIVE_MATRIX,
  PREFIX_CATEGORIES,
  PREPOSITION_GROUPS,
  SENTENCE_PATTERNS,
  SENTENCE_SCENARIOS,
  VERB_CONJUGATIONS,
} from "../data/a1_1_grammar";
import { getGenderLabel, getGenderStyleClasses } from "../utils/genderStyles";

export type GrammarLabTab = "articles" | "syntax" | "reference";

interface GrammarLabViewProps {
  lexicon: LexiconEntry[];
  onSpeak: (text: string, speed?: "normal" | "slow") => void;
  activeTab?: GrammarLabTab;
  onTabChange?: (tab: GrammarLabTab) => void;
}

type LabTab = GrammarLabTab;
type VerbGroupFilter = "all" | VerbConjugationEntry["group"];

function AnalogClockSvg({
  hourAngle,
  minuteAngle,
  size = 88,
}: {
  hourAngle: number;
  minuteAngle: number;
  size?: number;
}) {
  const ticks = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="50" cy="50" r="46" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
      {ticks.map((deg) => {
        const isMajor = deg % 90 === 0;
        return (
          <line
            key={deg}
            x1="50"
            y1={isMajor ? "8" : "10"}
            x2="50"
            y2={isMajor ? "16" : "14"}
            stroke={isMajor ? "#0F172A" : "#94A3B8"}
            strokeWidth={isMajor ? "2.2" : "1.4"}
            strokeLinecap="round"
            transform={`rotate(${deg} 50 50)`}
          />
        );
      })}
      {/* Hour hand */}
      <line
        x1="50"
        y1="50"
        x2="50"
        y2="27"
        stroke="#0F172A"
        strokeWidth="3.5"
        strokeLinecap="round"
        transform={`rotate(${hourAngle} 50 50)`}
      />
      {/* Minute hand */}
      <line
        x1="50"
        y1="50"
        x2="50"
        y2="16"
        stroke="#1D4ED8"
        strokeWidth="2.4"
        strokeLinecap="round"
        transform={`rotate(${minuteAngle} 50 50)`}
      />
      <circle cx="50" cy="50" r="3.5" fill="#1D4ED8" />
    </svg>
  );
}

const VERB_GROUP_LABELS: Record<VerbGroupFilter, string> = {
  all: "All (19)",
  irregular: "sein / haben",
  regular: "Regular",
  stem_changing: "Stem-Changing",
  separable: "Separable",
  modal: "Modal Verbs",
};

export function GrammarLabView({
  lexicon,
  onSpeak,
  activeTab: controlledTab,
  onTabChange,
}: GrammarLabViewProps) {
  const [internalTab, setInternalTab] = useState<LabTab>("articles");
  const activeTab = controlledTab ?? internalTab;
  const setActiveTab = (tab: LabTab) => {
    setInternalTab(tab);
    onTabChange?.(tab);
  };

  // Tab 1: Articles & Possessives State
  const [grammaticalCase, setGrammaticalCase] = useState<"nominative" | "accusative" | "dative">("nominative");
  const [determinerType, setDeterminerType] = useState<"definite" | "indefinite" | "negation">("definite");
  const [possCase, setPossCase] = useState<"nom" | "akk" | "dat">("nom");
  const [drillIdx, setDrillIdx] = useState(0);
  const [drillCase, setDrillCase] = useState<"nominative" | "accusative">("nominative");
  const [drillSelected, setDrillSelected] = useState<string | null>(null);

  // Tab 2: V2 Sentence Lab & Verbs State
  const [selectedPatternId, setSelectedPatternId] = useState(SENTENCE_PATTERNS[0].id);
  const [scenarioId, setScenarioId] = useState(SENTENCE_SCENARIOS[0].id);
  const [subjectIdx, setSubjectIdx] = useState(0);
  const [verbIdx, setVerbIdx] = useState(0);
  const [timeIdx, setTimeIdx] = useState(0);
  const [objectIdx, setObjectIdx] = useState(0);
  const [clauseOrder, setClauseOrder] = useState<"subject_first" | "time_first" | "yes_no">("subject_first");

  const [verbFilter, setVerbFilter] = useState<VerbGroupFilter>("all");
  const [selectedVerbInfinitive, setSelectedVerbInfinitive] = useState<string>(VERB_CONJUGATIONS[0].infinitive);
  const [prepGroupId, setPrepGroupId] = useState<"accusative" | "dative" | "two_way">("accusative");

  // Custom Sentence AI Grammar Check
  const [customSentence, setCustomSentence] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [checkResult, setCheckResult] = useState<GrammarCheckResult | null>(null);
  const [checkError, setCheckError] = useState<string | null>(null);

  // Tab 3: Clock, Numbers, Colors & Opposites State
  const [selectedClockId, setSelectedClockId] = useState(CLOCK_TIMES[6].id);
  const [numberMode, setNumberMode] = useState<"cardinal" | "ordinal">("cardinal");

  const drillNoun = lexicon[drillIdx % lexicon.length];
  const expectedDrillArticle = useMemo(() => {
    if (drillCase === "nominative") return drillNoun.article ?? "der";
    return drillNoun.accusativeArticle ?? drillNoun.article ?? "der";
  }, [drillCase, drillNoun]);

  const activePattern =
    SENTENCE_PATTERNS.find((p) => p.id === selectedPatternId) ?? SENTENCE_PATTERNS[0];

  const activeScenario =
    SENTENCE_SCENARIOS.find((s) => s.id === scenarioId) ?? SENTENCE_SCENARIOS[0];
  const currentSubject = activeScenario.subjects[subjectIdx] ?? activeScenario.subjects[0];
  const currentVerb = activeScenario.verbs[verbIdx] ?? activeScenario.verbs[0];
  const currentTime = activeScenario.times[timeIdx] ?? activeScenario.times[0];
  const currentObject = activeScenario.objects[objectIdx] ?? activeScenario.objects[0];

  const conjugatedVerb = useMemo(() => {
    if (verbIdx === 0) return currentSubject.verbForm;
    if (verbIdx === 1) return currentSubject.moechteForm;
    return currentSubject.habenForm;
  }, [currentSubject, verbIdx]);

  const builtSlots = useMemo(() => {
    const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
    const lowerSubj = currentSubject.text === "Sie" ? "Sie" : currentSubject.text.toLowerCase();

    if (clauseOrder === "subject_first") {
      return [
        { pos: "Pos 1 · Vorfeld", role: "Subject", text: currentSubject.text, isVerb: false, gender: undefined },
        { pos: "Pos 2 · Verb Anchor", role: `Verb (${currentVerb.base})`, text: conjugatedVerb, isVerb: true, gender: undefined },
        { pos: "Pos 3 · Mittelfeld", role: "Time / Context", text: currentTime.text, isVerb: false, gender: undefined },
        { pos: "Pos 4 · Object", role: "Direct Object", text: currentObject.text, isVerb: false, gender: currentObject.gender },
      ];
    }
    if (clauseOrder === "time_first") {
      return [
        { pos: "Pos 1 · Vorfeld", role: "Time (Fronted)", text: cap(currentTime.text), isVerb: false, gender: undefined },
        { pos: "Pos 2 · Verb Anchor", role: `Verb (${currentVerb.base})`, text: conjugatedVerb, isVerb: true, gender: undefined },
        { pos: "Pos 3 · Mittelfeld", role: "Subject (Inverted)", text: lowerSubj, isVerb: false, gender: undefined },
        { pos: "Pos 4 · Object", role: "Direct Object", text: currentObject.text, isVerb: false, gender: currentObject.gender },
      ];
    }
    return [
      { pos: "Pos 1 · Verb Fronted", role: "V1 Question Verb", text: cap(conjugatedVerb), isVerb: true, gender: undefined },
      { pos: "Pos 2 · Subject", role: "Subject", text: lowerSubj, isVerb: false, gender: undefined },
      { pos: "Pos 3 · Mittelfeld", role: "Time / Context", text: currentTime.text, isVerb: false, gender: undefined },
      { pos: "Pos 4 · Object", role: "Direct Object", text: `${currentObject.text}?`, isVerb: false, gender: currentObject.gender },
    ];
  }, [clauseOrder, conjugatedVerb, currentObject, currentSubject.text, currentTime.text, currentVerb.base]);

  const builtSentence =
    builtSlots.map((s) => s.text).join(" ") + (clauseOrder === "yes_no" ? "" : ".");

  const filteredVerbs = useMemo(() => {
    if (verbFilter === "all") return VERB_CONJUGATIONS;
    return VERB_CONJUGATIONS.filter((v) => v.group === verbFilter);
  }, [verbFilter]);

  const activeVerbEntry = useMemo(() => {
    return (
      filteredVerbs.find((v) => v.infinitive === selectedVerbInfinitive) ??
      filteredVerbs[0] ??
      VERB_CONJUGATIONS[0]
    );
  }, [filteredVerbs, selectedVerbInfinitive]);

  const activePrepGroup =
    PREPOSITION_GROUPS.find((g) => g.id === prepGroupId) ?? PREPOSITION_GROUPS[0];

  const activeClock = CLOCK_TIMES.find((c) => c.id === selectedClockId) ?? CLOCK_TIMES[0];

  const handleCheckCustomSentence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customSentence.trim()) return;
    setIsChecking(true);
    setCheckError(null);
    setCheckResult(null);

    try {
      const res = await fetch("/api/grammar-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sentence: customSentence.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Could not analyze sentence.");
      }
      setCheckResult(data as GrammarCheckResult);
    } catch (err: unknown) {
      setCheckError(err instanceof Error ? err.message : "Grammar check failed.");
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="space-y-8" data-view-root="grammar">
      {/* Lab Header & Mode Selector */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#475569]">Visual Grammar System · Level A1.1</p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#0F172A]">
            Article Usage, Verbs & Reference Lab
          </h1>
        </div>

        <div
          className="grid grid-cols-1 sm:grid-cols-3 lg:inline-flex items-stretch gap-1 p-1 bg-[#F1F5F9] rounded-lg w-full lg:w-auto"
          role="tablist"
          aria-label="Grammar Lab Sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "articles"}
            onClick={() => setActiveTab("articles")}
            className={`px-3.5 py-2.5 sm:py-2 text-xs font-medium rounded-md transition-colors text-center leading-tight flex items-center justify-center lg:whitespace-nowrap cursor-pointer ${
              activeTab === "articles" ? "bg-white text-[#0F172A] shadow-sm" : "text-[#475569] hover:text-[#0F172A]"
            }`}
          >
            Articles & Possessives
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "syntax"}
            onClick={() => setActiveTab("syntax")}
            className={`px-3.5 py-2.5 sm:py-2 text-xs font-medium rounded-md transition-colors text-center leading-tight flex items-center justify-center lg:whitespace-nowrap cursor-pointer ${
              activeTab === "syntax" ? "bg-white text-[#0F172A] shadow-sm" : "text-[#475569] hover:text-[#0F172A]"
            }`}
          >
            Sentence Structure & Verbs
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "reference"}
            onClick={() => setActiveTab("reference")}
            className={`px-3.5 py-2.5 sm:py-2 text-xs font-medium rounded-md transition-colors text-center leading-tight flex items-center justify-center lg:whitespace-nowrap cursor-pointer ${
              activeTab === "reference" ? "bg-white text-[#0F172A] shadow-sm" : "text-[#475569] hover:text-[#0F172A]"
            }`}
          >
            Clock, Numbers & Guides
          </button>
        </div>
      </div>

      {activeTab === "articles" && (
        <div className="space-y-8">
          {/* Interactive Article Matrix */}
          <section
            data-note-anchor="grammar-articles"
            data-anchor-label="Articles Across Cases"
            className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-8 space-y-6"
          >
            <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-[#0F172A]">
                  How German Articles Work Across Cases
                </h2>
                <p className="text-xs text-[#475569] mt-1">
                  Toggle Case and Article Type to see clearly why only Masculine changes in A1.1 Accusative, plus a Dative preview.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 w-full xl:w-auto">
                <div className="grid grid-cols-3 sm:inline-flex items-stretch gap-1 p-1 bg-[#F1F5F9] rounded-lg w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setGrammaticalCase("nominative")}
                    className={`px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors text-center leading-tight flex items-center justify-center sm:whitespace-nowrap cursor-pointer ${
                      grammaticalCase === "nominative"
                        ? "bg-white text-[#0F172A] shadow-sm"
                        : "text-[#475569] hover:text-[#0F172A]"
                    }`}
                  >
                    Nominativ (Subject)
                  </button>
                  <button
                    type="button"
                    onClick={() => setGrammaticalCase("accusative")}
                    className={`px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors text-center leading-tight flex items-center justify-center sm:whitespace-nowrap cursor-pointer ${
                      grammaticalCase === "accusative"
                        ? "bg-white text-[#0F172A] shadow-sm"
                        : "text-[#475569] hover:text-[#0F172A]"
                    }`}
                  >
                    Akkusativ (Object)
                  </button>
                  <button
                    type="button"
                    onClick={() => setGrammaticalCase("dative")}
                    className={`px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors text-center leading-tight flex items-center justify-center sm:whitespace-nowrap cursor-pointer ${
                      grammaticalCase === "dative"
                        ? "bg-white text-[#0F172A] shadow-sm"
                        : "text-[#475569] hover:text-[#0F172A]"
                    }`}
                  >
                    Dativ (Preview)
                  </button>
                </div>

                <div className="grid grid-cols-3 sm:inline-flex items-stretch gap-1 p-1 bg-[#F1F5F9] rounded-lg w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setDeterminerType("definite")}
                    className={`px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors text-center leading-tight flex items-center justify-center sm:whitespace-nowrap cursor-pointer ${
                      determinerType === "definite"
                        ? "bg-white text-[#0F172A] shadow-sm"
                        : "text-[#475569] hover:text-[#0F172A]"
                    }`}
                  >
                    Definite (the)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeterminerType("indefinite")}
                    className={`px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors text-center leading-tight flex items-center justify-center sm:whitespace-nowrap cursor-pointer ${
                      determinerType === "indefinite"
                        ? "bg-white text-[#0F172A] shadow-sm"
                        : "text-[#475569] hover:text-[#0F172A]"
                    }`}
                  >
                    Indefinite (a/an)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeterminerType("negation")}
                    className={`px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors text-center leading-tight flex items-center justify-center sm:whitespace-nowrap cursor-pointer ${
                      determinerType === "negation"
                        ? "bg-white text-[#0F172A] shadow-sm"
                        : "text-[#475569] hover:text-[#0F172A]"
                    }`}
                  >
                    Negation (kein)
                  </button>
                </div>
              </div>
            </div>

            {/* 4 Gender Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {ARTICLE_GENDER_RULES.map((rule) => {
                let activeWord = rule.article;
                let samplePhrase = "";

                if (rule.gender === "m") {
                  if (grammaticalCase === "dative") {
                    activeWord =
                      determinerType === "definite"
                        ? "dem"
                        : determinerType === "indefinite"
                        ? "einem"
                        : "keinem";
                    samplePhrase = `Ich fahre mit ${activeWord} Zug.`;
                  } else {
                    if (determinerType === "definite") activeWord = grammaticalCase === "nominative" ? "der" : "den";
                    if (determinerType === "indefinite") activeWord = grammaticalCase === "nominative" ? "ein" : "einen";
                    if (determinerType === "negation") activeWord = grammaticalCase === "nominative" ? "kein" : "keinen";
                    samplePhrase =
                      grammaticalCase === "nominative"
                        ? `${activeWord.charAt(0).toUpperCase() + activeWord.slice(1)} Kaffee ist heiß.`
                        : `Ich trinke ${activeWord} Kaffee.`;
                  }
                } else if (rule.gender === "f") {
                  if (grammaticalCase === "dative") {
                    activeWord =
                      determinerType === "definite"
                        ? "der"
                        : determinerType === "indefinite"
                        ? "einer"
                        : "keiner";
                    samplePhrase = `Ich spreche mit ${activeWord} Frau.`;
                  } else {
                    if (determinerType === "definite") activeWord = "die";
                    if (determinerType === "indefinite") activeWord = "eine";
                    if (determinerType === "negation") activeWord = "keine";
                    samplePhrase =
                      grammaticalCase === "nominative"
                        ? `${activeWord.charAt(0).toUpperCase() + activeWord.slice(1)} Brezel ist frisch.`
                        : `Ich nehme ${activeWord} Brezel.`;
                  }
                } else if (rule.gender === "n") {
                  if (grammaticalCase === "dative") {
                    activeWord =
                      determinerType === "definite"
                        ? "dem"
                        : determinerType === "indefinite"
                        ? "einem"
                        : "keinem";
                    samplePhrase = `Ich spiele mit ${activeWord} Kind.`;
                  } else {
                    if (determinerType === "definite") activeWord = "das";
                    if (determinerType === "indefinite") activeWord = "ein";
                    if (determinerType === "negation") activeWord = "kein";
                    samplePhrase =
                      grammaticalCase === "nominative"
                        ? `${activeWord.charAt(0).toUpperCase() + activeWord.slice(1)} Wasser ist kalt.`
                        : `Ich möchte ${activeWord} Wasser.`;
                  }
                } else {
                  if (grammaticalCase === "dative") {
                    activeWord =
                      determinerType === "definite"
                        ? "den (+n)"
                        : determinerType === "indefinite"
                        ? "— (none)"
                        : "keinen (+n)";
                    samplePhrase =
                      determinerType === "definite"
                        ? "Ich lerne mit den Büchern."
                        : determinerType === "indefinite"
                        ? "Ich lerne mit Büchern."
                        : "Ich lerne mit keinen Büchern.";
                  } else {
                    if (determinerType === "definite") activeWord = "die";
                    if (determinerType === "indefinite") activeWord = "— (none)";
                    if (determinerType === "negation") activeWord = "keine";
                    samplePhrase =
                      determinerType === "indefinite"
                        ? "Hier sind Bücher."
                        : grammaticalCase === "nominative"
                        ? `${activeWord.charAt(0).toUpperCase() + activeWord.slice(1)} Bücher sind neu.`
                        : `Ich kaufe ${activeWord} Bücher.`;
                  }
                }

                const shiftedInAccusative = rule.gender === "m" && grammaticalCase === "accusative";
                const shiftedInDative = grammaticalCase === "dative";

                return (
                  <div
                    key={rule.gender}
                    className={`rounded-xl border p-5 flex flex-col justify-between gap-4 ${
                      shiftedInAccusative
                        ? "border-[#0284C7] bg-[#F0F9FF]"
                        : shiftedInDative
                        ? "border-[#4338CA]/40 bg-[#EEF2FF]/45"
                        : "border-[#E2E8F0] bg-[#F8FAFC]"
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold" style={{ color: rule.colorHex }}>
                          {rule.label}
                        </span>
                        {shiftedInAccusative && (
                          <span className="font-semibold text-[#0369A1]">Shifts in Accusative</span>
                        )}
                        {shiftedInDative && (
                          <span className="font-semibold text-[#4338CA]">Dative form</span>
                        )}
                      </div>

                      <p className="text-3xl font-semibold text-[#0F172A] pt-1" data-lang="de">{activeWord}</p>

                      <button
                        type="button"
                        onClick={() => onSpeak(samplePhrase)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:underline text-left cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span data-lang="de">{samplePhrase}</span>
                      </button>
                    </div>

                    <ul className="pt-3 border-t border-[#E2E8F0] space-y-1.5 text-xs text-[#475569]">
                      {rule.cues.map((cue, idx) => (
                        <li key={idx}>• {cue}</li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Possessive Articles Matrix */}
          <section
            data-note-anchor="grammar-possessives"
            data-anchor-label="Possessive Articles Matrix"
            className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-8 space-y-6"
          >
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-[#0F172A]">
                  Possessive Articles (mein, dein, sein, ihr, unser, euer, Ihr)
                </h2>
                <p className="text-xs text-[#475569] mt-1">
                  Possessives copy the exact endings of <span className="font-mono text-[#0F172A]">ein / eine / keinen</span>. Click any cell to hear it with a family noun.
                </p>
              </div>

              <div className="grid grid-cols-3 sm:inline-flex items-stretch gap-1 p-1 bg-[#F1F5F9] rounded-lg w-full lg:w-auto">
                {(
                  [
                    { id: "nom", label: "Nominativ" },
                    { id: "akk", label: "Akkusativ" },
                    { id: "dat", label: "Dativ (Preview)" },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setPossCase(c.id)}
                    className={`px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors text-center leading-tight flex items-center justify-center sm:whitespace-nowrap cursor-pointer ${
                      possCase === c.id ? "bg-white text-[#0F172A] shadow-sm" : "text-[#475569] hover:text-[#0F172A]"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Mobile Card Matrix (zero horizontal scroll) */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
              {POSSESSIVE_MATRIX.map((row) => {
                const forms = row[possCase];
                const cleanPrimary = (val: string) => val.split(" / ")[0];
                const nounSuffix = possCase === "dat" ? "Kindern" : "Kinder";

                return (
                  <div
                    key={row.owner}
                    className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3.5 space-y-2.5"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-[#0F172A]">{row.owner}</span>
                      <span className="text-xs text-[#64748B]">({row.gloss})</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { label: "M · Vater", color: "text-[#0284C7]", val: forms.m, noun: "Vater" },
                          { label: "F · Mutter", color: "text-[#DC2626]", val: forms.f, noun: "Mutter" },
                          { label: "N · Kind", color: "text-[#059669]", val: forms.n, noun: "Kind" },
                          { label: `PL · ${nounSuffix}`, color: "text-[#D97706]", val: forms.pl, noun: nounSuffix },
                        ] as const
                      ).map((cell) => (
                        <button
                          key={cell.label}
                          type="button"
                          onClick={() => onSpeak(`${cleanPrimary(cell.val)} ${cell.noun}`)}
                          className="bg-white border border-[#E2E8F0] hover:border-[#1D4ED8] rounded-lg px-3 py-2 text-left flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <span className={`block text-[11px] font-semibold ${cell.color}`}>{cell.label}</span>
                            <span className="block text-sm font-semibold text-[#0F172A] leading-tight">
                              {cell.val}
                            </span>
                          </div>
                          <Volume2 className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Full Table */}
            <div className="hidden md:block">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs text-[#475569]">
                    <th className="py-2.5 pr-4 font-medium">Owner</th>
                    <th className="py-2.5 px-3 font-semibold text-[#0284C7]">M · Vater</th>
                    <th className="py-2.5 px-3 font-semibold text-[#DC2626]">F · Mutter</th>
                    <th className="py-2.5 px-3 font-semibold text-[#059669]">N · Kind</th>
                    <th className="py-2.5 pl-3 font-semibold text-[#D97706]">PL · Kinder</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {POSSESSIVE_MATRIX.map((row) => {
                    const forms = row[possCase];
                    const cleanPrimary = (val: string) => val.split(" / ")[0];
                    const nounSuffix = possCase === "dat" ? "Kindern" : "Kinder";

                    return (
                      <tr key={row.owner} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 pr-4">
                          <span className="font-semibold text-[#0F172A]">{row.owner}</span>
                          <span className="text-xs text-[#64748B] ml-2">({row.gloss})</span>
                        </td>
                        {(
                          [
                            { val: forms.m, noun: "Vater" },
                            { val: forms.f, noun: "Mutter" },
                            { val: forms.n, noun: "Kind" },
                            { val: forms.pl, noun: nounSuffix },
                          ] as const
                        ).map((cell, idx) => (
                          <td key={idx} className="py-2.5 px-3">
                            <button
                              type="button"
                              onClick={() => onSpeak(`${cleanPrimary(cell.val)} ${cell.noun}`)}
                              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F172A] hover:text-[#1D4ED8] cursor-pointer whitespace-nowrap"
                            >
                              <span>{cell.val}</span>
                              <Volume2 className="w-3 h-3 text-[#94A3B8]" aria-hidden="true" />
                            </button>
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-4 py-3 text-xs text-[#475569] leading-relaxed">
              <span className="font-semibold text-[#0F172A]">Key Check (euer): </span>
              When <span className="font-mono text-[#0F172A]">euer</span> adds an ending (<span className="font-mono">-e, -en, -em, -er</span>), drop the inner <span className="font-mono">e</span>: write{" "}
              <span className="font-semibold text-[#0F172A]">eure, euren, eurem, eurer</span> (never &ldquo;eueren&rdquo;). Notice also that formal{" "}
              <span className="font-semibold text-[#0F172A]">Ihr / Ihre</span> (Your) is always capitalized.
            </div>
          </section>

          {/* Interactive Rapid Article Drill */}
          <section
            data-note-anchor="grammar-article-drill"
            data-anchor-label="Rapid Article Drill"
            className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center"
          >
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                <p className="text-xs font-medium text-[#475569]">Interactive Article Drill ({lexicon.length} A1.1 Nouns)</p>
                <div className="grid grid-cols-2 sm:inline-flex items-stretch gap-1 p-1 bg-[#F1F5F9] rounded-lg w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setDrillCase("nominative");
                      setDrillSelected(null);
                    }}
                    className={`px-2.5 py-2 sm:py-1 text-xs font-medium rounded text-center leading-tight flex items-center justify-center transition-colors cursor-pointer ${
                      drillCase === "nominative" ? "bg-white text-[#0F172A] shadow-sm" : "text-[#475569]"
                    }`}
                  >
                    Nominativ (der/die/das)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDrillCase("accusative");
                      setDrillSelected(null);
                    }}
                    className={`px-2.5 py-2 sm:py-1 text-xs font-medium rounded text-center leading-tight flex items-center justify-center transition-colors cursor-pointer ${
                      drillCase === "accusative" ? "bg-white text-[#0F172A] shadow-sm" : "text-[#475569]"
                    }`}
                  >
                    Akkusativ (den/die/das)
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-sm text-[#475569]">
                  {drillCase === "nominative"
                    ? "Choose the Nominative article for:"
                    : `Complete: "Ich brauche ___ ${drillNoun.word}" (Direct Object)`}
                </p>
                <div className="flex items-center gap-3">
                  <h3 className="text-2xl sm:text-3xl font-semibold text-[#0F172A]">{drillNoun.word}</h3>
                  <button
                    type="button"
                    onClick={() => onSpeak(`${drillNoun.article ?? ""} ${drillNoun.word}`)}
                    aria-label={`Hear ${drillNoun.word}`}
                    className="p-2 rounded-lg border border-[#E2E8F0] text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-[#64748B]">
                  Meaning: {drillNoun.en} · <span className="font-mono">{drillNoun.ipa}</span> · Plural: {drillNoun.plural}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-2">
                <div className="grid grid-cols-3 gap-2 flex-1">
                  {(drillCase === "nominative" ? ["der", "die", "das"] : ["den", "die", "das"]).map((option) => {
                    const chosen = drillSelected === option;
                    const isCorrect = option === expectedDrillArticle;
                    let style = "bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A] hover:border-[#94A3B8]";
                    if (drillSelected) {
                      if (isCorrect) style = "bg-[#ECFDF5] border-[#059669] text-[#047857]";
                      else if (chosen) style = "bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C]";
                    }

                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => {
                          setDrillSelected(option);
                          if (isCorrect) {
                            onSpeak(`${option} ${drillNoun.word}`);
                          }
                        }}
                        className={`px-4 py-2.5 rounded-lg border text-sm font-semibold text-center transition-colors cursor-pointer ${style}`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setDrillIdx((prev) => (prev + 1) % lexicon.length);
                    setDrillSelected(null);
                  }}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-[#0F172A] text-white text-xs font-medium text-center hover:bg-[#1E293B] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Next Noun
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-5 space-y-2.5">
              <p className="text-xs font-semibold text-[#0F172A]">Gender Clue & Usage</p>
              {drillSelected ? (
                <div className="space-y-2 text-xs leading-relaxed">
                  <p className={drillSelected === expectedDrillArticle ? "text-[#047857] font-semibold" : "text-[#B91C1C] font-semibold"}>
                    {drillSelected === expectedDrillArticle
                      ? `Correct — ${expectedDrillArticle} ${drillNoun.word}`
                      : `Answer is "${expectedDrillArticle} ${drillNoun.word}"`}
                  </p>
                  <p className="text-[#334155]">
                    {getGenderLabel(drillNoun.gender)} · {drillNoun.genderRule}
                  </p>
                  <p className="text-[#475569] pt-1 border-t border-[#E2E8F0]">
                    Example: <span className="font-medium text-[#0F172A]">{drillNoun.exampleDe}</span> ({drillNoun.exampleEn})
                  </p>
                </div>
              ) : (
                <p className="text-xs text-[#475569] leading-relaxed">
                  Select an article on the left to reveal the gender cue, plural pattern, and hear the noun-article pair pronounced together.
                </p>
              )}
            </div>
          </section>
        </div>
      )}

      {activeTab === "syntax" && (
        <div className="space-y-8">
          {/* Interactive V2 Sentence Structure Builder */}
          <section
            data-note-anchor="grammar-v2-builder"
            data-anchor-label="Interactive V2 Clause Builder"
            className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-8 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-[#0F172A]">
                  Interactive V2 Clause Builder
                </h2>
                <p className="text-xs text-[#475569] mt-1">
                  Flip between Subject-First, Time-First, and Yes/No Question to watch the conjugated verb anchor itself cleanly.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:inline-flex items-stretch gap-1 p-1 bg-[#F1F5F9] rounded-lg w-full sm:w-auto">
                {SENTENCE_SCENARIOS.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => {
                      setScenarioId(sc.id);
                      setSubjectIdx(0);
                      setVerbIdx(0);
                      setTimeIdx(0);
                      setObjectIdx(0);
                    }}
                    className={`px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors text-center leading-tight flex items-center justify-center sm:whitespace-nowrap cursor-pointer ${
                      scenarioId === sc.id ? "bg-white text-[#0F172A] shadow-sm" : "text-[#475569]"
                    }`}
                  >
                    {sc.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Clause Order Mode Switch */}
            <div className="space-y-2">
              <span className="block text-xs font-medium text-[#475569]">Word Order Mode:</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setClauseOrder("subject_first")}
                  className={`w-full px-3.5 py-2.5 rounded-lg text-xs font-medium border text-center leading-tight flex items-center justify-center transition-colors cursor-pointer ${
                    clauseOrder === "subject_first"
                      ? "bg-[#0F172A] text-white border-[#0F172A]"
                      : "bg-white text-[#0F172A] border-[#E2E8F0] hover:bg-[#F8FAFC]"
                  }`}
                >
                  Standard V2 (Subject First)
                </button>
                <button
                  type="button"
                  onClick={() => setClauseOrder("time_first")}
                  className={`w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-medium border text-center leading-tight transition-colors cursor-pointer ${
                    clauseOrder === "time_first"
                      ? "bg-[#4338CA] text-white border-[#4338CA]"
                      : "bg-white text-[#0F172A] border-[#E2E8F0] hover:bg-[#F8FAFC]"
                  }`}
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Inverted V2 (Time First)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setClauseOrder("yes_no")}
                  className={`w-full px-3.5 py-2.5 rounded-lg text-xs font-medium border text-center leading-tight flex items-center justify-center transition-colors cursor-pointer ${
                    clauseOrder === "yes_no"
                      ? "bg-[#1D4ED8] text-white border-[#1D4ED8]"
                      : "bg-white text-[#0F172A] border-[#E2E8F0] hover:bg-[#F8FAFC]"
                  }`}
                >
                  Yes / No Question (Verb First V1)
                </button>
              </div>
            </div>

            {/* Visual 4-Slot Architecture Stage */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              {builtSlots.map((slot, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSpeak(slot.text.replace(/[?]/g, ""))}
                  className={`text-left rounded-xl p-4 border transition-colors cursor-pointer ${
                    slot.isVerb
                      ? "bg-[#EEF2FF] border-[#4338CA]"
                      : slot.gender
                      ? getGenderStyleClasses(slot.gender)
                      : "bg-[#F8FAFC] border-[#E2E8F0]"
                  }`}
                >
                  <p className={`text-[11px] font-mono ${slot.isVerb ? "text-[#4338CA] font-semibold" : "text-[#475569]"}`}>
                    {slot.pos}
                  </p>
                  <p className="mt-1.5 text-xl font-semibold text-[#0F172A]">{slot.text}</p>
                  <p className="mt-1 text-xs text-[#475569]">
                    {slot.role}
                    {slot.gender ? ` · ${getGenderLabel(slot.gender)}` : ""}
                  </p>
                </button>
              ))}
            </div>

            {/* Resulting Sentence & Playback */}
            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs text-[#475569]">Assembled German Sentence</p>
                <p className="text-lg sm:text-2xl font-semibold text-[#0F172A] mt-0.5 break-words" data-lang="de">{builtSentence}</p>
              </div>
              <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto shrink-0">
                <button
                  type="button"
                  onClick={() => onSpeak(builtSentence, "normal")}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F172A] text-white text-xs font-medium hover:bg-[#1E293B] whitespace-nowrap cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                  <span>Listen</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSpeak(builtSentence, "slow")}
                  className="inline-flex items-center justify-center px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] bg-white text-[#0F172A] text-xs font-medium hover:bg-[#F8FAFC] whitespace-nowrap cursor-pointer"
                >
                  Slow 0.75x
                </button>
              </div>
            </div>

            {/* Tile Selectors (uniform 2-col grids per category) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-[#E2E8F0]">
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#475569]">Subject (Pronoun)</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {activeScenario.subjects.map((sub, i) => (
                    <button
                      key={sub.text}
                      type="button"
                      onClick={() => setSubjectIdx(i)}
                      className={`px-3 py-2 rounded-lg text-xs font-medium border text-center leading-tight cursor-pointer ${
                        subjectIdx === i
                          ? "bg-[#0F172A] text-white border-[#0F172A]"
                          : "bg-white text-[#0F172A] border-[#E2E8F0]"
                      }`}
                    >
                      {sub.text}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[#475569]">Verb (Auto-Conjugated)</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {activeScenario.verbs.map((v, i) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setVerbIdx(i)}
                      className={`px-3 py-2 rounded-lg text-xs font-medium border text-center leading-tight cursor-pointer ${
                        verbIdx === i
                          ? "bg-[#4338CA] text-white border-[#4338CA]"
                          : "bg-white text-[#0F172A] border-[#E2E8F0]"
                      }`}
                    >
                      {v.base}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[#475569]">Time / Context</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {activeScenario.times.map((t, i) => (
                    <button
                      key={t.text}
                      type="button"
                      onClick={() => setTimeIdx(i)}
                      className={`px-2.5 py-2 rounded-lg text-xs font-medium border text-center leading-tight cursor-pointer ${
                        timeIdx === i
                          ? "bg-[#0F172A] text-white border-[#0F172A]"
                          : "bg-white text-[#0F172A] border-[#E2E8F0]"
                      }`}
                    >
                      {t.text}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[#475569]">Object (Accusative)</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {activeScenario.objects.map((o, i) => (
                    <button
                      key={o.text}
                      type="button"
                      onClick={() => setObjectIdx(i)}
                      className={`px-2.5 py-2 rounded-lg text-xs font-medium border text-center leading-tight cursor-pointer ${
                        objectIdx === i
                          ? "bg-[#0F172A] text-white border-[#0F172A]"
                          : "bg-white text-[#0F172A] border-[#E2E8F0]"
                      }`}
                    >
                      {o.text}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Verb Conjugation Explorer */}
          <section
            data-note-anchor="grammar-verbs"
            data-anchor-label="Verb Conjugation Explorer"
            className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-8 space-y-6"
          >
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-[#0F172A]">
                  A1.1 Verb Conjugation Explorer
                </h2>
                <p className="text-xs text-[#475569] mt-1">
                  Inspect regular, stem-changing (<span className="font-mono">e→i, a→ä</span>), separable, and all 6 modal verbs.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:inline-flex items-stretch gap-1 p-1 bg-[#F1F5F9] rounded-lg w-full lg:w-auto">
                {(Object.keys(VERB_GROUP_LABELS) as VerbGroupFilter[]).map((group) => (
                  <button
                    key={group}
                    type="button"
                    onClick={() => {
                      setVerbFilter(group);
                      const firstMatch =
                        group === "all"
                          ? VERB_CONJUGATIONS[0]
                          : VERB_CONJUGATIONS.find((v) => v.group === group);
                      if (firstMatch) setSelectedVerbInfinitive(firstMatch.infinitive);
                    }}
                    className={`px-2.5 py-2 lg:py-1.5 text-xs font-medium rounded-md transition-colors text-center leading-tight flex items-center justify-center lg:whitespace-nowrap cursor-pointer ${
                      verbFilter === group ? "bg-white text-[#0F172A] shadow-sm" : "text-[#475569] hover:text-[#0F172A]"
                    }`}
                  >
                    {VERB_GROUP_LABELS[group]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Verb Picker */}
              <div className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2">
                {filteredVerbs.map((verb) => {
                  const active = verb.infinitive === activeVerbEntry.infinitive;
                  return (
                    <button
                      key={verb.infinitive}
                      type="button"
                      onClick={() => setSelectedVerbInfinitive(verb.infinitive)}
                      className={`text-left px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? "bg-[#0F172A] text-white border-[#0F172A]"
                          : "bg-[#F8FAFC] text-[#0F172A] border-[#E2E8F0] hover:border-[#94A3B8]"
                      }`}
                    >
                      <p className="text-sm font-semibold truncate">{verb.infinitive}</p>
                      <p className={`text-[11px] truncate ${active ? "text-[#CBD5E1]" : "text-[#64748B]"}`}>
                        {verb.meaning}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Active Conjugation Table */}
              <div className="lg:col-span-7 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#475569]">
                      <span className="font-mono text-[#1D4ED8] font-semibold">
                        {VERB_GROUP_LABELS[activeVerbEntry.group]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{activeVerbEntry.meaning}</span>
                    </div>
                    <h3 className="text-2xl font-semibold text-[#0F172A] mt-0.5">
                      {activeVerbEntry.infinitive}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSpeak(activeVerbEntry.infinitive)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                    <span>Hear Infinitive</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {(
                    [
                      { p: "ich", form: activeVerbEntry.forms.ich },
                      { p: "du", form: activeVerbEntry.forms.du },
                      { p: "er / sie / es", form: activeVerbEntry.forms.erSieEs },
                      { p: "wir", form: activeVerbEntry.forms.wir },
                      { p: "ihr", form: activeVerbEntry.forms.ihr },
                      { p: "sie / Sie", form: activeVerbEntry.forms.sieSie },
                    ] as const
                  ).map((item) => {
                    const spokenPhrase = `${item.p.split(" / ")[0]} ${item.form.replace(" ... ", " ")}`;
                    return (
                      <button
                        key={item.p}
                        type="button"
                        onClick={() => onSpeak(spokenPhrase)}
                        className="text-left bg-white border border-[#E2E8F0] hover:border-[#1D4ED8] rounded-lg px-3.5 py-2.5 transition-colors cursor-pointer"
                      >
                        <p className="text-[11px] font-mono text-[#64748B]">{item.p}</p>
                        <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{item.form}</p>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-[#E2E8F0] space-y-2.5">
                  <p className="text-xs text-[#475569] leading-relaxed">{activeVerbEntry.note}</p>
                  <button
                    type="button"
                    onClick={() => onSpeak(activeVerbEntry.exampleDe)}
                    className="w-full flex items-center justify-between gap-3 bg-white border border-[#E2E8F0] hover:border-[#1D4ED8] rounded-lg px-4 py-3 text-left transition-colors cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#0F172A]">{activeVerbEntry.exampleDe}</p>
                      <p className="text-xs text-[#64748B]">{activeVerbEntry.exampleEn}</p>
                    </div>
                    <Volume2 className="w-4 h-4 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Prefixes & Prepositions Reference */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section
              data-note-anchor="grammar-prefixes"
              data-anchor-label="Separable & Inseparable Prefixes"
              className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5"
            >
              <div>
                <h3 className="text-base font-semibold text-[#0F172A]">
                  Separable vs. Inseparable Verb Prefixes
                </h3>
                <p className="text-xs text-[#475569] mt-1">
                  Click any verb to hear how stress highlights separable prefixes vs. unstressed inseparable ones.
                </p>
              </div>

              <div className="space-y-4">
                {PREFIX_CATEGORIES.map((cat) => (
                  <div key={cat.type} className="space-y-2.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h4 className="text-xs font-semibold text-[#0F172A]">{cat.type}</h4>
                      <span className="text-[11px] text-[#64748B]">{cat.rule}</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {cat.items.map((item) => (
                        <button
                          key={item.prefix}
                          type="button"
                          onClick={() => onSpeak(item.example)}
                          className="text-left bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#1D4ED8] rounded-lg px-3 py-2 transition-colors cursor-pointer"
                        >
                          <p className="text-xs font-mono font-semibold text-[#1D4ED8]">{item.prefix}</p>
                          <p className="text-xs font-semibold text-[#0F172A] truncate">{item.example}</p>
                          <p className="text-[11px] text-[#64748B] truncate">{item.gloss}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section
              data-note-anchor="grammar-prepositions"
              data-anchor-label="Prepositions by Case"
              className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-6 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-[#0F172A]">Prepositions by Case</h3>
                  <p className="text-xs text-[#475569] mt-0.5">{activePrepGroup.rule}</p>
                </div>

                <div className="grid grid-cols-3 sm:inline-flex items-stretch gap-1 p-1 bg-[#F1F5F9] rounded-lg w-full sm:w-auto shrink-0">
                  {(
                    [
                      { id: "accusative", label: "Accusative" },
                      { id: "dative", label: "Dative" },
                      { id: "two_way", label: "Two-Way" },
                    ] as const
                  ).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setPrepGroupId(g.id)}
                      className={`px-2.5 py-2 sm:py-1 text-xs font-medium rounded text-center leading-tight flex items-center justify-center transition-colors sm:whitespace-nowrap cursor-pointer ${
                        prepGroupId === g.id ? "bg-white text-[#0F172A] shadow-sm" : "text-[#475569]"
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-[#F1F5F9]">
                {activePrepGroup.items.map((item) => (
                  <button
                    key={item.de}
                    type="button"
                    onClick={() => onSpeak(item.exampleDe)}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#F8FAFC] px-2 rounded-lg transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0F172A]">
                        {item.de}{" "}
                        <span className="text-xs font-normal text-[#64748B]">({item.en})</span>
                      </p>
                      <p className="text-xs text-[#475569] leading-snug break-words">{item.exampleDe}</p>
                    </div>
                    <Volume2 className="w-4 h-4 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* Reference Syntax Patterns + Custom AI Grammar Check */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section
              data-note-anchor="grammar-blueprints"
              data-anchor-label="Core Sentence Blueprints"
              className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-6 space-y-4"
            >
              <h3 className="text-base font-semibold text-[#0F172A]">4 Core A1.1 Sentence Blueprints</h3>
              <div className="grid grid-cols-2 gap-2">
                {SENTENCE_PATTERNS.map((pat) => (
                  <button
                    key={pat.id}
                    type="button"
                    onClick={() => setSelectedPatternId(pat.id)}
                    className={`w-full px-3 py-2 rounded-lg text-xs font-medium border text-center leading-tight flex items-center justify-center cursor-pointer ${
                      selectedPatternId === pat.id
                        ? "bg-[#0F172A] text-white border-[#0F172A]"
                        : "bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]"
                    }`}
                  >
                    {pat.modeLabel}
                  </button>
                ))}
              </div>

              <div className="pt-2 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-[#0F172A]">{activePattern.title}</h4>
                  <button
                    type="button"
                    onClick={() => onSpeak(activePattern.slots.map((s) => s.text).join(" "))}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Hear Pattern</span>
                  </button>
                </div>
                <p className="text-xs text-[#475569] leading-relaxed">{activePattern.ruleSummary}</p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  {activePattern.slots.map((slot, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-lg border ${
                        slot.role === "verb"
                          ? "bg-[#EEF2FF] border-[#4338CA]/40"
                          : "bg-[#F8FAFC] border-[#E2E8F0]"
                      }`}
                    >
                      <p className="text-[10px] font-mono text-[#64748B]">{slot.position}</p>
                      <p className="text-sm font-semibold text-[#0F172A] mt-1">{slot.text}</p>
                      <p className="text-[11px] text-[#475569]">{slot.gloss}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Custom Sentence Grammar Validator */}
            <section className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-[#0F172A]">Check Your Own A1.1 Sentence</h3>
                <p className="text-xs text-[#475569]">
                  Write a German sentence to inspect article gender, Accusative endings, and V2 verb placement.
                </p>
              </div>

              <form onSubmit={handleCheckCustomSentence} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={customSentence}
                  onChange={(e) => setCustomSentence(e.target.value)}
                  placeholder="e.g. Heute ich trinke einen Kaffee."
                  className="flex-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 text-sm text-[#0F172A]"
                />
                <button
                  type="submit"
                  disabled={isChecking || !customSentence.trim()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-medium hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isChecking ? "Checking..." : "Check Sentence"}</span>
                </button>
              </form>

              {checkError && (
                <div className="flex items-start gap-2 bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] rounded-lg p-3 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{checkError}</span>
                </div>
              )}

              {checkResult && (
                <div className="pt-3 border-t border-[#E2E8F0] space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                        checkResult.isValid ? "text-[#047857]" : "text-[#B45309]"
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{checkResult.isValid ? "Grammatically Correct" : "Suggested Adjustment"} · {checkResult.ruleTag}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onSpeak(checkResult.correctedSentence)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Hear Corrected</span>
                    </button>
                  </div>

                  <p className="text-base font-semibold text-[#0F172A]">{checkResult.correctedSentence}</p>
                  <p className="text-xs text-[#475569]">
                    {checkResult.englishTranslation} — {checkResult.explanation}
                  </p>

                  {checkResult.breakdown?.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
                      {checkResult.breakdown.map((b, i) => (
                        <div key={i} className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-2.5">
                          <p className="text-xs font-semibold text-[#0F172A]">{b.token}</p>
                          <p className="text-[11px] font-mono text-[#1D4ED8]">{b.role}</p>
                          {b.note && <p className="text-[11px] text-[#64748B] mt-0.5">{b.note}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {activeTab === "reference" && (
        <div className="space-y-8">
          {/* Interactive Clock Time Inspector */}
          <section
            data-note-anchor="grammar-clocks"
            data-anchor-label="Telling Time & Clocks"
            className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-[#0F172A]">
                  Telling Time in German (Wie spät ist es?)
                </h2>
                <p className="text-xs text-[#475569] mt-1">
                  Crucial rule: <span className="font-mono text-[#0F172A]">halb zwei</span> means{" "}
                  <span className="font-semibold text-[#0F172A]">1:30</span> (halfway to two), never 2:30. Click any clock to hear both formal & spoken forms.
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs text-[#475569]">
                <Clock className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                <span>12 Key Dial Positions</span>
              </div>
            </div>

            {/* Active Clock Spotlight + 12-Clock Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-6 space-y-5">
                <div className="flex items-center gap-5">
                  <AnalogClockSvg
                    hourAngle={activeClock.hourAngle}
                    minuteAngle={activeClock.minuteAngle}
                    size={104}
                  />
                  <div>
                    <p className="text-xs text-[#475569]">Digital Time</p>
                    <p className="text-3xl font-semibold font-mono tabular-nums text-[#0F172A]">
                      {activeClock.digital}
                    </p>
                    <p className="text-xs text-[#64748B] mt-0.5">English: {activeClock.english}</p>
                  </div>
                </div>

                <div className="space-y-2.5 pt-3 border-t border-[#E2E8F0]">
                  <button
                    type="button"
                    onClick={() => onSpeak(`Es ist ${activeClock.germanColloquial}.`)}
                    className="w-full flex items-center justify-between gap-3 bg-white border border-[#E2E8F0] hover:border-[#1D4ED8] rounded-lg px-4 py-3 text-left transition-colors cursor-pointer"
                  >
                    <div>
                      <p className="text-[11px] font-mono text-[#1D4ED8]">Everyday Spoken (Inoffiziell)</p>
                      <p className="text-base font-semibold text-[#0F172A]">
                        Es ist {activeClock.germanColloquial}.
                      </p>
                    </div>
                    <Volume2 className="w-4 h-4 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onSpeak(`Es ist ${activeClock.germanFormal}.`)}
                    className="w-full flex items-center justify-between gap-3 bg-white border border-[#E2E8F0] hover:border-[#1D4ED8] rounded-lg px-4 py-3 text-left transition-colors cursor-pointer"
                  >
                    <div>
                      <p className="text-[11px] font-mono text-[#475569]">Timetable & Official (Offiziell)</p>
                      <p className="text-base font-semibold text-[#0F172A]">
                        Es ist {activeClock.germanFormal}.
                      </p>
                    </div>
                    <Volume2 className="w-4 h-4 text-[#475569] shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {CLOCK_TIMES.map((clock) => {
                  const selected = clock.id === activeClock.id;
                  return (
                    <button
                      key={clock.id}
                      type="button"
                      onClick={() => {
                        setSelectedClockId(clock.id);
                        onSpeak(`Es ist ${clock.germanColloquial}.`);
                      }}
                      className={`p-3 rounded-xl border flex flex-col items-center text-center gap-2 transition-colors cursor-pointer ${
                        selected
                          ? "bg-[#EFF6FF] border-[#1D4ED8]"
                          : "bg-white border-[#E2E8F0] hover:border-[#94A3B8]"
                      }`}
                    >
                      <AnalogClockSvg hourAngle={clock.hourAngle} minuteAngle={clock.minuteAngle} size={64} />
                      <div>
                        <p className="text-xs font-mono tabular-nums font-semibold text-[#0F172A]">
                          {clock.digital}
                        </p>
                        <p className="text-[11px] text-[#475569] leading-tight mt-0.5">
                          {clock.germanColloquial}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* German Numbers 1-100 & Ordinals */}
          <section
            data-note-anchor="grammar-numbers"
            data-anchor-label="Numbers 1–100 & Ordinals"
            className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-8 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-[#0F172A]">
                  Numbers 1–100 & Ordinal Forms
                </h2>
                <p className="text-xs text-[#475569] mt-1">
                  {numberMode === "cardinal"
                    ? "Note spelling: dreißig uses ß (not z), and 60/70 drop letters (sechzig, siebzig). Click any number to listen."
                    : "Ordinals 1–19 end in -te (irregular: erste, dritte, siebte, achte); 20+ end in -ste (zwanzigste)."}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:inline-flex items-stretch gap-1 p-1 bg-[#F1F5F9] rounded-lg w-full sm:w-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setNumberMode("cardinal")}
                  className={`px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors text-center leading-tight flex items-center justify-center sm:whitespace-nowrap cursor-pointer ${
                    numberMode === "cardinal" ? "bg-white text-[#0F172A] shadow-sm" : "text-[#475569]"
                  }`}
                >
                  Cardinal (eins, zwei)
                </button>
                <button
                  type="button"
                  onClick={() => setNumberMode("ordinal")}
                  className={`px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors text-center leading-tight flex items-center justify-center sm:whitespace-nowrap cursor-pointer ${
                    numberMode === "ordinal" ? "bg-white text-[#0F172A] shadow-sm" : "text-[#475569]"
                  }`}
                >
                  Ordinal (erste, zweite)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
              {GERMAN_NUMBERS_CARDS.map((item) => {
                const spokenText =
                  numberMode === "cardinal"
                    ? item.de.replace("(ein)", "ein")
                    : item.ordinal;
                const displayWord = numberMode === "cardinal" ? item.de : item.ordinal;

                return (
                  <button
                    key={item.n}
                    type="button"
                    onClick={() => onSpeak(spokenText)}
                    className="bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#1D4ED8] hover:bg-[#EFF6FF]/40 rounded-lg p-3 text-left transition-colors min-h-[68px] flex flex-col justify-between cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1 w-full">
                      <span className="text-xs font-mono tabular-nums font-semibold text-[#1D4ED8]">
                        {numberMode === "ordinal" ? `${item.n}.` : item.n}
                      </span>
                      <Volume2 className="w-3 h-3 text-[#94A3B8] shrink-0" aria-hidden="true" />
                    </div>
                    <p className="text-sm font-semibold text-[#0F172A] mt-1 leading-snug break-words" data-lang="de">{displayWord}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Colors & Opposite Adjectives */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section
              data-note-anchor="grammar-colors"
              data-anchor-label="Die Farben (Colors)"
              className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-6 space-y-4"
            >
              <div>
                <h3 className="text-base font-semibold text-[#0F172A]">Die Farben (Colors)</h3>
                <p className="text-xs text-[#475569] mt-0.5">
                  Click any color to hear its pronunciation. Add <span className="font-mono">hell-</span> (light) or{" "}
                  <span className="font-mono">dunkel-</span> (dark) to refine shades.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {COLOR_PALETTE_VOCAB.map((c) => (
                  <button
                    key={c.de}
                    type="button"
                    onClick={() => onSpeak(c.de.split(" / ")[0])}
                    className="flex items-center gap-2.5 bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#1D4ED8] rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer"
                  >
                    <span
                      className="w-5 h-5 rounded-full border border-[#CBD5E1] shrink-0"
                      style={{ backgroundColor: c.hex }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0F172A] leading-snug break-words">{c.de}</p>
                      <p className="text-[11px] text-[#64748B] leading-tight">{c.en}</p>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            <section
              data-note-anchor="grammar-opposites"
              data-anchor-label="Adjective Opposites"
              className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-6 space-y-4"
            >
              <div>
                <h3 className="text-base font-semibold text-[#0F172A]">Adjective Opposites (Gegenteile)</h3>
                <p className="text-xs text-[#475569] mt-0.5">
                  Click either word in a pair to hear crisp articulation. Spelling updated to modern German (<span className="font-mono">rau</span> without h).
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {OPPOSITE_ADJECTIVES.map((pair) => (
                  <div
                    key={pair.a}
                    className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => onSpeak(pair.a)}
                      className="text-left hover:text-[#1D4ED8] cursor-pointer min-w-0 flex-1"
                    >
                      <p className="text-xs font-semibold text-[#0F172A] leading-snug">{pair.a}</p>
                      <p className="text-[11px] text-[#64748B] leading-tight">{pair.enA}</p>
                    </button>
                    <span className="text-xs text-[#94A3B8] shrink-0" aria-hidden="true">↔</span>
                    <button
                      type="button"
                      onClick={() => onSpeak(pair.b)}
                      className="text-right hover:text-[#1D4ED8] cursor-pointer min-w-0 flex-1"
                    >
                      <p className="text-xs font-semibold text-[#0F172A] leading-snug">{pair.b}</p>
                      <p className="text-[11px] text-[#64748B] leading-tight">{pair.enB}</p>
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
