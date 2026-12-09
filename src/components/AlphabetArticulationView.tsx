import { useMemo, useState } from "react";
import { Volume2, Snail, Mic, Camera } from "lucide-react";
import {
  ARTICULATION_PHOTO_SETS,
  GERMAN_ALPHABET,
  type ArticulationGroupId,
  type GermanAlphabetEntry,
} from "../data/a1_1_alphabet";

interface AlphabetArticulationViewProps {
  activeText: string | null;
  isLoadingAudio: boolean;
  onSpeak: (text: string, speed?: "normal" | "slow") => void;
  onPracticeWord: (word: string, ipa: string, gloss: string) => void;
}

function VocalTractSchematic({ group }: { group: ArticulationGroupId }) {
  // Clean sagittal vocal tract diagram highlighting tongue arch, lip posture, and airflow
  const isRoundedLips = group === "umlauts" || group === "clusters";
  const isLabiodental = group === "labial";
  const isFrontTongue = group === "alveolar" || group === "umlauts" || group === "clusters";
  const isBackTongue = group === "fricatives";

  return (
    <svg
      viewBox="0 0 280 210"
      className="w-full h-auto"
      role="img"
      aria-label={`Sagittal vocal tract diagram for ${group} articulation`}
    >
      <rect x="0" y="0" width="280" height="210" rx="10" fill="#F8FAFC" />
      {/* Subtle coordinate grid */}
      <path d="M0 70 H280 M0 140 H280 M93 0 V210 M186 0 V210" stroke="#E2E8F0" strokeWidth="1" />

      {/* Upper palate & alveolar ridge profile */}
      <path
        d="M58 76 C84 56, 138 48, 186 64 C210 72, 224 94, 224 140"
        fill="none"
        stroke="#0F172A"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {/* Upper & lower teeth indicators */}
      <rect x="52" y="74" width="10" height="14" rx="2" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.5" />
      <rect
        x={isLabiodental ? "46" : "52"}
        y="122"
        width="10"
        height="13"
        rx="2"
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth="1.5"
      />

      {/* Upper & lower lip contour */}
      <path
        d={
          isRoundedLips
            ? "M30 78 Q46 72 52 80"
            : "M38 74 Q48 72 54 78"
        }
        fill="none"
        stroke="#1D4ED8"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d={
          isRoundedLips
            ? "M30 128 Q46 134 52 126"
            : isLabiodental
            ? "M40 120 Q52 104 60 124"
            : "M38 134 Q48 136 54 128"
        }
        fill="none"
        stroke="#1D4ED8"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Tongue curve */}
      <path
        d={
          isFrontTongue
            ? "M62 114 C82 82, 126 84, 174 114 C194 128, 200 156, 198 182"
            : isBackTongue
            ? "M68 128 C96 116, 136 68, 178 86 C198 96, 204 144, 202 182"
            : "M64 132 C98 124, 138 118, 180 124 C198 128, 204 156, 202 182"
        }
        fill="none"
        stroke="#DC2626"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Airflow trajectory */}
      <path
        d={
          isRoundedLips
            ? "M186 104 C144 92, 92 94, 24 103"
            : "M186 106 C142 96, 94 98, 30 104"
        }
        fill="none"
        stroke="#0284C7"
        strokeWidth="1.75"
        strokeDasharray="4 4"
      />
      <polygon points="24,104 33,99 33,109" fill="#0284C7" />

      {/* Labels */}
      <text x="12" y="22" fontSize="10" fill="#475569" fontFamily="IBM Plex Mono, monospace">
        Lips
      </text>
      <text x="82" y="42" fontSize="10" fill="#475569" fontFamily="IBM Plex Mono, monospace">
        Palate
      </text>
      <text x="112" y="168" fontSize="10" fill="#DC2626" fontFamily="IBM Plex Mono, monospace">
        Tongue
      </text>
      <text x="14" y="194" fontSize="10" fill="#0284C7" fontFamily="IBM Plex Mono, monospace">
        Airflow
      </text>
    </svg>
  );
}

export function AlphabetArticulationView({
  activeText,
  isLoadingAudio,
  onSpeak,
  onPracticeWord,
}: AlphabetArticulationViewProps) {
  const [filter, setFilter] = useState<"all" | "Vowel" | "Umlaut & ß" | "Consonant">("all");
  const [selectedLetter, setSelectedLetter] = useState<string>("Ü");
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const filteredAlphabet = useMemo(() => {
    if (filter === "all") return GERMAN_ALPHABET;
    return GERMAN_ALPHABET.filter((entry) => entry.category === filter);
  }, [filter]);

  const currentEntry: GermanAlphabetEntry = useMemo(
    () => GERMAN_ALPHABET.find((item) => item.letter === selectedLetter) ?? GERMAN_ALPHABET[0],
    [selectedLetter]
  );

  const currentPhotoSet = useMemo(
    () =>
      ARTICULATION_PHOTO_SETS.find((set) => set.id === currentEntry.photoSetId) ??
      ARTICULATION_PHOTO_SETS[0],
    [currentEntry.photoSetId]
  );

  const handleSelectPhotoSet = (setId: ArticulationGroupId) => {
    const firstLetterInSet = GERMAN_ALPHABET.find((l) => l.photoSetId === setId);
    if (firstLetterInSet) {
      setSelectedLetter(firstLetterInSet.letter);
      setFilter("all");
    }
  };

  return (
    <div className="space-y-10" data-view-root="alphabet">
      {/* Header & Category Filter */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <p className="text-xs text-[#475569]">
            30 German Letters (A–Z + Ä, Ö, Ü, ß) · 6 Articulation Photo Sets
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#0F172A]">
            Alphabet & Mouth-Posture Atlas
          </h1>
        </div>

        <div
          className="grid grid-cols-2 sm:inline-flex items-stretch gap-1 p-1 bg-[#F1F5F9] rounded-lg w-full md:w-auto shrink-0"
          role="group"
          aria-label="Filter German alphabet"
        >
          {(["all", "Vowel", "Umlaut & ß", "Consonant"] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors flex items-center justify-center text-center leading-tight cursor-pointer ${
                filter === cat
                  ? "bg-white text-[#0F172A] shadow-sm"
                  : "text-[#475569] hover:text-[#0F172A]"
              }`}
            >
              {cat === "all" ? "All 30 Letters" : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive 30-Letter Selector Strip */}
      <section
        data-note-anchor="alphabet-matrix"
        data-anchor-label="German Alphabet Matrix"
        aria-label="German Alphabet Matrix"
        className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
          <span>Click any letter to inspect its articulation photo, vocal-tract posture, and hear native German audio</span>
          <span className="font-mono tabular-nums">{filteredAlphabet.length} letters shown</span>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-10 gap-2">
          {filteredAlphabet.map((item) => {
            const isSelected = item.letter === currentEntry.letter;
            const isSpecial = item.category === "Umlaut & ß";
            return (
              <button
                key={item.letter}
                type="button"
                onClick={() => {
                  setSelectedLetter(item.letter);
                  onSpeak(`${item.germanName}. ${item.exampleWord}`);
                }}
                className={`rounded-lg border px-1.5 py-2.5 text-center transition-all cursor-pointer flex flex-col items-center justify-center min-w-0 ${
                  isSelected
                    ? "bg-[#0F172A] text-white border-[#0F172A]"
                    : isSpecial
                    ? "bg-[#EFF6FF] border-[#93C5FD] text-[#0F172A] hover:border-[#1D4ED8]"
                    : "bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A] hover:border-[#94A3B8]"
                }`}
              >
                <span className="block text-base sm:text-lg font-semibold leading-tight">
                  {item.letter}
                  <span className={`text-sm font-normal ml-0.5 ${isSelected ? "text-[#CBD5E1]" : "text-[#64748B]"}`}>
                    {item.lowercase !== item.letter ? item.lowercase : ""}
                  </span>
                </span>
                <span
                  data-lang="de"
                  className={`block text-[11px] font-mono mt-0.5 leading-tight break-words ${isSelected ? "text-[#93C5FD]" : "text-[#64748B]"}`}
                >
                  {item.germanName}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Two-Zone Articulation Photo & Vocal Tract Inspector */}
      <section
        data-note-anchor="alphabet-inspector"
        data-anchor-label="Mouth Posture & Letter Spotlight"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
      >
        {/* Left/Top Stage: Illustrative Articulation Photo + Sagittal Schematic */}
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs text-[#475569]">Articulation Photo Set · {currentPhotoSet.postureLabel}</p>
              <h2 className="text-lg font-semibold text-[#0F172A]">{currentPhotoSet.title}</h2>
            </div>
            <span className="text-xs font-mono text-[#1D4ED8]">
              Shared by: {currentPhotoSet.lettersCovered.join(" · ")}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
            <div className="sm:col-span-7 rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#F8FAFC] aspect-[4/3]">
              {!failedImages[currentPhotoSet.id] ? (
                <img
                  src={currentPhotoSet.imagePath}
                  alt={currentPhotoSet.imageAlt}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [currentPhotoSet.id]: true }))
                  }
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center gap-2">
                  <Camera className="w-6 h-6 text-[#64748B]" aria-hidden="true" />
                  <p className="text-xs font-medium text-[#0F172A]">{currentPhotoSet.title}</p>
                </div>
              )}
            </div>

            <div className="sm:col-span-5 flex flex-col justify-between gap-3">
              <div className="border border-[#E2E8F0] rounded-xl p-2 bg-[#F8FAFC]">
                <VocalTractSchematic group={currentPhotoSet.id} />
              </div>
              <p className="text-[11px] text-[#475569] leading-relaxed">
                Schematic: Blue line shows lip contact/rounding; red line shows tongue arch height.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs leading-relaxed">
            <div>
              <p className="font-semibold text-[#0F172A] mb-1">Lip Posture</p>
              <p className="text-[#475569]">{currentPhotoSet.lipShape}</p>
            </div>
            <div>
              <p className="font-semibold text-[#0F172A] mb-1">Tongue Placement</p>
              <p className="text-[#475569]">{currentPhotoSet.tonguePlacement}</p>
            </div>
            <div>
              <p className="font-semibold text-[#0F172A] mb-1">Airflow & Voicing</p>
              <p className="text-[#475569]">{currentPhotoSet.airflowNote}</p>
            </div>
          </div>
        </div>

        {/* Right/Bottom Control & Letter Spotlight Deck */}
        <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
              <div className="min-w-0">
                <p className="text-xs text-[#475569]">{currentEntry.category} · German Name &ldquo;{currentEntry.germanName}&rdquo;</p>
                <div className="flex flex-wrap items-baseline gap-3 mt-1">
                  <span className="text-4xl sm:text-5xl font-bold text-[#0F172A] font-display">
                    {currentEntry.letter}
                    {currentEntry.lowercase !== currentEntry.letter ? ` ${currentEntry.lowercase}` : ""}
                  </span>
                  <span className="text-base sm:text-lg font-mono text-[#1D4ED8]">{currentEntry.ipa}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSpeak(currentEntry.germanName)}
                disabled={isLoadingAudio && activeText === currentEntry.germanName}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg bg-[#0F172A] text-white text-xs font-medium hover:bg-[#1E293B] transition-colors text-center leading-tight shrink-0 cursor-pointer"
              >
                <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Hear Letter</span>
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#0F172A]">How to Articulate &ldquo;{currentEntry.letter}&rdquo;</p>
              <p className="text-sm text-[#334155] leading-relaxed">{currentEntry.articulationTip}</p>
            </div>

            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs text-[#475569]">A1.1 Anchor Word</p>
                  <p className="text-2xl font-semibold text-[#0F172A] break-words" data-lang="de">
                    {currentEntry.exampleWord}
                  </p>
                  <p className="text-xs text-[#475569]">
                    {currentEntry.exampleGloss} · <span className="font-mono">{currentEntry.exampleIpa}</span>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onSpeak(currentEntry.exampleWord, "normal")}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-[#1D4ED8] text-white text-xs font-medium hover:bg-[#1E40AF] transition-colors text-center leading-tight cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Listen 1.0x</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSpeak(currentEntry.exampleWord, "slow")}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-[#E2E8F0] bg-white text-[#0F172A] text-xs font-medium hover:bg-[#F8FAFC] transition-colors text-center leading-tight cursor-pointer"
                >
                  <Snail className="w-3.5 h-3.5 text-[#475569] shrink-0" aria-hidden="true" />
                  <span>Slow 0.75x</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onPracticeWord(
                      currentEntry.exampleWord,
                      currentEntry.exampleIpa,
                      currentEntry.exampleGloss
                    )
                  }
                  className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-[#1D4ED8]/30 bg-[#EFF6FF] text-[#1D4ED8] text-xs font-medium hover:bg-[#DBEAFE] transition-colors text-center leading-tight cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Test My Speech</span>
                </button>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
            <span>Letters in this posture:</span>
            <div className="flex flex-wrap gap-1.5">
              {currentPhotoSet.lettersCovered.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setSelectedLetter(ch)}
                  className={`px-2 py-0.5 rounded font-mono text-xs border cursor-pointer ${
                    ch === currentEntry.letter
                      ? "bg-[#0F172A] text-white border-[#0F172A]"
                      : "bg-[#F8FAFC] text-[#0F172A] border-[#E2E8F0]"
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Complete 6 Articulation Photo Sets Gallery */}
      <section
        data-note-anchor="alphabet-posture-sets"
        data-anchor-label="Articulation Photo Sets"
        className="space-y-4"
      >
        <div>
          <h2 className="text-xl font-semibold text-[#0F172A]">All 6 Articulation Photo Sets</h2>
          <p className="text-xs text-[#475569] mt-1">
            Select any visual posture set to inspect its mouth mechanics and hear its German letters
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {ARTICULATION_PHOTO_SETS.map((set) => {
            const active = set.id === currentPhotoSet.id;
            return (
              <button
                key={set.id}
                type="button"
                onClick={() => handleSelectPhotoSet(set.id)}
                className={`text-left bg-white border rounded-xl overflow-hidden transition-all cursor-pointer flex flex-col ${
                  active ? "border-[#1D4ED8] ring-2 ring-[#1D4ED8]/20" : "border-[#E2E8F0] hover:border-[#94A3B8]"
                }`}
              >
                <div className="aspect-[4/3] w-full bg-[#F8FAFC] overflow-hidden border-b border-[#E2E8F0]">
                  {!failedImages[set.id] ? (
                    <img
                      src={set.imagePath}
                      alt={set.imageAlt}
                      referrerPolicy="no-referrer"
                      onError={() => setFailedImages((prev) => ({ ...prev, [set.id]: true }))}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-[#64748B]">
                      {set.title}
                    </div>
                  )}
                </div>

                <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-[11px] font-mono text-[#1D4ED8]">{set.lettersCovered.join(" · ")}</p>
                    <h3 className="text-base font-semibold text-[#0F172A] mt-1">{set.title}</h3>
                    <p className="text-xs text-[#475569] mt-1 leading-relaxed">{set.lipShape}</p>
                  </div>
                  <p className="text-xs font-medium text-[#0F172A] pt-2 border-t border-[#F1F5F9]">
                    {active ? "Currently selected" : "Inspect posture & letters"}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
