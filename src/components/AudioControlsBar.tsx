import { Volume2, Download, Trash2, X, BookOpenText, Bookmark } from "lucide-react";
import type { LearnerProgress } from "../types/curriculum";
import type { LocalModelStatus } from "../hooks/useGermanSpeechEngine";

interface AudioControlsBarProps {
  progress: LearnerProgress;
  onUpdateSettings: (
    patch: Partial<
      Pick<
        LearnerProgress,
        "audioEngine" | "playbackSpeed" | "voiceName" | "wordLookupEnabled" | "wordLookupAutoSpeak"
      >
    >
  ) => void;
  notice: string | null;
  onDismissNotice: () => void;
  piperStatus: LocalModelStatus;
  onPreloadPiper: () => void;
  onClearPiperCache: () => void;
  notesCount: number;
  onOpenNotesDrawer: () => void;
}

export function AudioControlsBar({
  progress,
  onUpdateSettings,
  notice,
  onDismissNotice,
  piperStatus,
  onPreloadPiper,
  onClearPiperCache,
  notesCount,
  onOpenNotesDrawer,
}: AudioControlsBarProps) {
  const isPiperReadyOrCached = piperStatus.cached || piperStatus.state === "ready";

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 sm:px-4 sm:py-3 flex flex-col gap-3">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 sm:gap-4">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3 w-full lg:w-auto">
          <div className="flex items-center gap-2 text-xs font-medium text-[#475569] shrink-0">
            <Volume2 className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
            <span>Sound Engine</span>
          </div>

          <div
            className="grid grid-cols-3 sm:inline-flex items-stretch gap-1 p-1 bg-[#F1F5F9] rounded-lg w-full sm:w-auto"
            role="group"
            aria-label="Audio Engine"
          >
            {(
              [
                { id: "local_piper", label: "Local (Piper)" },
                { id: "gemini", label: "Gemini AI" },
                { id: "browser", label: "Browser" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateSettings({ audioEngine: opt.id })}
                className={`min-w-0 px-1.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors text-center leading-tight flex items-center justify-center sm:whitespace-nowrap cursor-pointer ${
                  progress.audioEngine === opt.id
                    ? "bg-white text-[#0F172A] shadow-sm"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div
            className="grid grid-cols-2 sm:inline-flex items-stretch gap-1 p-1 bg-[#F1F5F9] rounded-lg w-full sm:w-auto"
            role="group"
            aria-label="Playback Speed"
          >
            <button
              type="button"
              onClick={() => onUpdateSettings({ playbackSpeed: "normal" })}
              className={`px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors text-center leading-tight flex items-center justify-center sm:whitespace-nowrap tabular-nums cursor-pointer ${
                progress.playbackSpeed === "normal"
                  ? "bg-white text-[#0F172A] shadow-sm"
                  : "text-[#475569] hover:text-[#0F172A]"
              }`}
            >
              1.0x Normal
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ playbackSpeed: "slow" })}
              className={`px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors text-center leading-tight flex items-center justify-center sm:whitespace-nowrap tabular-nums cursor-pointer ${
                progress.playbackSpeed === "slow"
                  ? "bg-white text-[#0F172A] shadow-sm"
                  : "text-[#475569] hover:text-[#0F172A]"
              }`}
            >
              0.75x Slow
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full lg:w-auto">
          {progress.audioEngine === "gemini" && (
            <label className="flex items-center justify-between sm:justify-start gap-2 text-xs text-[#475569] w-full sm:w-auto">
              <span className="whitespace-nowrap">Instructor Voice</span>
              <select
                value={progress.voiceName}
                onChange={(e) =>
                  onUpdateSettings({
                    voiceName: e.target.value as LearnerProgress["voiceName"],
                  })
                }
                className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2.5 py-2 sm:py-1.5 text-xs font-medium text-[#0F172A] min-w-0 flex-1 sm:flex-initial"
              >
                <option value="Kore">Kore (Clear Female)</option>
                <option value="Charon">Charon (Calm Male)</option>
                <option value="Zephyr">Zephyr (Warm Neutral)</option>
                <option value="Puck">Puck (Crisp Male)</option>
                <option value="Fenrir">Fenrir (Deep Male)</option>
              </select>
            </label>
          )}

          {progress.audioEngine === "local_piper" && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 w-full sm:w-auto">
              {piperStatus.state === "downloading" ? (
                <div className="flex items-center gap-2.5 w-full sm:w-56">
                  <div className="flex-1 h-2 bg-[#E2E8F0] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#1D4ED8] transition-transform duration-150 origin-left"
                      style={{
                        transform: `scaleX(${Math.max(0.05, piperStatus.progressPercent / 100)})`,
                      }}
                    />
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[#1D4ED8] shrink-0">
                    {piperStatus.progressPercent}%
                  </span>
                </div>
              ) : isPiperReadyOrCached ? (
                <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
                  <span className="text-xs text-[#047857] font-medium">
                    Thorsten-High 30M · Cached offline
                  </span>
                  <button
                    type="button"
                    onClick={onClearPiperCache}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Clear Cache</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onPreloadPiper}
                  disabled={piperStatus.state === "checking"}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 sm:py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-medium hover:bg-[#1E293B] transition-colors text-center leading-tight cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Download Offline Voice (113 MB)</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* German Word Lookup & Unicode Study Notes Toolbar */}
      <div className="pt-2.5 border-t border-[#F1F5F9] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="flex items-center gap-2 text-xs text-[#475569] min-w-0">
          <BookOpenText className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
          <span className="leading-snug">
            Hover/hold German words for meaning · Right-click or hold blank area for Unicode notes
          </span>
        </div>

        <div className="grid grid-cols-3 sm:flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto shrink-0">
          <button
            type="button"
            onClick={() => onUpdateSettings({ wordLookupEnabled: !progress.wordLookupEnabled })}
            className={`min-w-0 min-h-[38px] sm:min-h-0 px-1.5 sm:px-3 py-1.5 rounded-lg border text-[11px] sm:text-xs font-medium transition-colors text-center leading-tight flex items-center justify-center sm:whitespace-nowrap cursor-pointer ${
              progress.wordLookupEnabled
                ? "bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]"
                : "bg-[#F8FAFC] border-[#E2E8F0] text-[#475569] hover:text-[#0F172A]"
            }`}
          >
            DE Lookup: {progress.wordLookupEnabled ? "On" : "Off"}
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ wordLookupAutoSpeak: !progress.wordLookupAutoSpeak })}
            disabled={!progress.wordLookupEnabled}
            className={`min-w-0 min-h-[38px] sm:min-h-0 px-1.5 sm:px-3 py-1.5 rounded-lg border text-[11px] sm:text-xs font-medium transition-colors text-center leading-tight flex items-center justify-center sm:whitespace-nowrap cursor-pointer disabled:opacity-50 ${
              progress.wordLookupAutoSpeak && progress.wordLookupEnabled
                ? "bg-[#0F172A] border-[#0F172A] text-white"
                : "bg-[#F8FAFC] border-[#E2E8F0] text-[#475569] hover:text-[#0F172A]"
            }`}
          >
            Auto-Speak: {progress.wordLookupAutoSpeak ? "On" : "Off"}
          </button>

          <button
            type="button"
            onClick={onOpenNotesDrawer}
            className="min-w-0 min-h-[38px] sm:min-h-0 inline-flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#1D4ED8] hover:bg-[#EFF6FF] text-[11px] sm:text-xs font-medium text-[#0F172A] transition-colors text-center leading-tight sm:whitespace-nowrap tabular-nums cursor-pointer"
          >
            <Bookmark className="w-3.5 h-3.5 text-[#1D4ED8] fill-[#DBEAFE] shrink-0" aria-hidden="true" />
            <span>Notes ({notesCount})</span>
          </button>
        </div>
      </div>

      {(notice || (progress.audioEngine === "local_piper" && piperStatus.error)) && (
        <div className="flex items-center justify-between gap-2 text-xs text-[#B45309] bg-[#FEF3C7] border border-[#FDE68A] rounded-lg px-3 py-1.5 min-w-0">
          <span className="break-words">
            {piperStatus.error && progress.audioEngine === "local_piper" ? piperStatus.error : notice}
          </span>
          {notice && (
            <button
              type="button"
              onClick={onDismissNotice}
              aria-label="Dismiss audio notice"
              className="text-[#92400E] hover:text-[#451A03] shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
