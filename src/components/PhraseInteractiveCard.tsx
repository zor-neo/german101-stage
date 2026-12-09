import { useState } from "react";
import { Mic, Volume2, Snail, ChevronDown, ChevronUp } from "lucide-react";
import type { PhraseItem } from "../types/curriculum";
import { getGenderLabel, getGenderStyleClasses, getRoleLabel } from "../utils/genderStyles";

interface PhraseInteractiveCardProps {
  phrase: PhraseItem;
  activeText: string | null;
  isLoadingAudio: boolean;
  bestScore?: number;
  onSpeak: (text: string, speed?: "normal" | "slow") => void;
  onPracticeSpeak: (phrase: PhraseItem) => void;
}

export function PhraseInteractiveCard({
  phrase,
  activeText,
  isLoadingAudio,
  bestScore,
  onSpeak,
  onPracticeSpeak,
}: PhraseInteractiveCardProps) {
  const [selectedTokenIdx, setSelectedTokenIdx] = useState<number | null>(null);
  const [showNotes, setShowNotes] = useState(false);

  const isPlayingFull = activeText === phrase.de;
  const selectedToken = selectedTokenIdx !== null ? phrase.tokens[selectedTokenIdx] : null;

  return (
    <article className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-6 transition-colors">
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
        <div className="space-y-1.5 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#475569]">
            <span>{phrase.phoneticFocus}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono break-all">{phrase.ipa}</span>
            {typeof bestScore === "number" && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums font-medium text-[#047857]">
                  Best Speaking: {bestScore}%
                </span>
              </>
            )}
          </div>

          <div className="pt-1 flex flex-wrap items-baseline gap-1.5" data-lang="de">
            {phrase.tokens.map((token, idx) => {
              const cleanWord = token.text.replace(/[.,?!]/g, "");
              const isWordActive = activeText === cleanWord;
              const isSelected = selectedTokenIdx === idx;
              const genderStyle = token.gender ? getGenderStyleClasses(token.gender) : "border-transparent hover:border-[#CBD5E1] hover:bg-[#F8FAFC]";

              return (
                <button
                  key={`${phrase.id}-tok-${idx}`}
                  type="button"
                  onClick={() => {
                    setSelectedTokenIdx(idx);
                    onSpeak(cleanWord);
                  }}
                  title={`Click to hear "${cleanWord}" (${token.gloss})`}
                  className={`px-2 py-1 rounded-lg border text-base sm:text-xl font-semibold transition-all cursor-pointer ${
                    token.gender ? genderStyle : "text-[#0F172A] " + genderStyle
                  } ${isSelected || isWordActive ? "ring-2 ring-[#1D4ED8]/40" : ""}`}
                >
                  {token.text}
                </button>
              );
            })}
          </div>

          <p className="text-sm text-[#475569] pt-1">{phrase.en}</p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto shrink-0">
          <button
            type="button"
            onClick={() => onSpeak(phrase.de, "normal")}
            disabled={isLoadingAudio && isPlayingFull}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              isPlayingFull
                ? "bg-[#1D4ED8] text-white"
                : "bg-[#0F172A] text-white hover:bg-[#1E293B]"
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isLoadingAudio && isPlayingFull ? "Loading..." : "Listen"}</span>
          </button>

          <button
            type="button"
            onClick={() => onSpeak(phrase.de, "slow")}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 rounded-lg text-xs font-medium border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Snail className="w-3.5 h-3.5 text-[#475569]" aria-hidden="true" />
            <span>Slow 0.75x</span>
          </button>

          <button
            type="button"
            onClick={() => onPracticeSpeak(phrase)}
            className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 rounded-lg text-xs font-medium border border-[#1D4ED8]/30 bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#DBEAFE] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Mic className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Practice Speaking</span>
          </button>
        </div>
      </div>

      {selectedToken && (
        <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 text-xs text-[#334155]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[#0F172A]">{selectedToken.text.replace(/[.,?!]/g, "")}</span>
            <span aria-hidden="true">·</span>
            <span>Meaning: {selectedToken.gloss}</span>
            <span aria-hidden="true">·</span>
            <span>Role: {getRoleLabel(selectedToken.role)}</span>
            {selectedToken.gender && selectedToken.gender !== "none" && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold">{getGenderLabel(selectedToken.gender)}</span>
              </>
            )}
            {selectedToken.ipa && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[#475569]">{selectedToken.ipa}</span>
              </>
            )}
          </div>
          <span className="text-[#64748B]">Click any word above to hear isolated pronunciation</span>
        </div>
      )}

      <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 sm:gap-4">
        <span className="text-xs font-mono text-[#64748B] min-w-0 break-words">Syllables: {phrase.syllables}</span>
        <button
          type="button"
          onClick={() => setShowNotes((prev) => !prev)}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>{showNotes ? "Hide articulation & grammar notes" : "Articulation & grammar notes"}</span>
          {showNotes ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {showNotes && (
        <div className="mt-3 pt-3 border-t border-[#F1F5F9] grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed text-[#334155]">
          <div>
            <p className="font-semibold text-[#0F172A] mb-1">Articulation Coach</p>
            <p>{phrase.phoneticTip}</p>
          </div>
          <div>
            <p className="font-semibold text-[#0F172A] mb-1">Structure & Grammar</p>
            <p>{phrase.grammarNote}</p>
          </div>
        </div>
      )}
    </article>
  );
}
