import { useMemo, useState } from "react";
import { Mic, Square, Volume2, Snail, RotateCcw, CheckCircle2, AlertCircle, Cpu, Download, Trash2 } from "lucide-react";
import type { LearnerProgress, PhraseItem, UnitModule } from "../types/curriculum";
import { A1_1_PHONEME_DRILLS } from "../data/a1_1_grammar";
import { useSpeechArticulationEvaluator } from "../hooks/useGermanSpeechEngine";

interface PronunciationStudioViewProps {
  units: UnitModule[];
  initialPhrase: PhraseItem | null;
  initialCustomWord?: string | null;
  progress: LearnerProgress;
  activeText: string | null;
  isLoadingAudio: boolean;
  onSpeak: (text: string, speed?: "normal" | "slow") => void;
  onScoreRecorded: (phraseId: string, score: number) => void;
}

function normalizeGermanWord(word: string): string {
  return word.toLowerCase().replace(/[.,?!„“"']/g, "").trim();
}

export function PronunciationStudioView({
  units,
  initialPhrase,
  initialCustomWord,
  progress,
  activeText,
  isLoadingAudio,
  onSpeak,
  onScoreRecorded,
}: PronunciationStudioViewProps) {
  const allPhrases = useMemo(() => units.flatMap((u) => u.phrases), [units]);
  const [selectedPhraseId, setSelectedPhraseId] = useState<string>(
    initialPhrase?.id ?? allPhrases[0]?.id ?? ""
  );
  const [customPhrase, setCustomPhrase] = useState(initialCustomWord ?? "");
  const [useCustomMode, setUseCustomMode] = useState(Boolean(initialCustomWord));
  const [waveImgFailed, setWaveImgFailed] = useState(false);

  const selectedPhrase = useMemo(
    () => allPhrases.find((p) => p.id === selectedPhraseId) ?? allPhrases[0],
    [allPhrases, selectedPhraseId]
  );

  const targetDe = useCustomMode && customPhrase.trim() ? customPhrase.trim() : selectedPhrase.de;
  const targetIpa = useCustomMode ? "" : selectedPhrase.ipa;

  const {
    isRecording,
    isEvaluating,
    liveTranscript,
    micLevel,
    evaluation,
    evaluationSource,
    error,
    whisperStatus,
    loadWhisperModel,
    clearWhisperCache,
    startRecording,
    stopAndEvaluate,
    resetEvaluation,
  } = useSpeechArticulationEvaluator();

  const liveTranscriptWords = useMemo(
    () => liveTranscript.split(/\s+/).map(normalizeGermanWord).filter(Boolean),
    [liveTranscript]
  );

  const targetWords = useMemo(() => targetDe.split(/\s+/).filter(Boolean), [targetDe]);

  const handleStop = async () => {
    const res = await stopAndEvaluate(targetDe, targetIpa);
    if (res && typeof res.overallScore === "number" && !useCustomMode) {
      onScoreRecorded(selectedPhrase.id, res.overallScore);
    }
  };

  return (
    <div className="space-y-10" data-view-root="pronunciation">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <p className="text-xs text-[#475569]">Real-Time Speech Recognition & Phonetics Coach</p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#0F172A]">
            Pronunciation & Articulation Studio
          </h1>
        </div>

        <div className="grid grid-cols-2 sm:inline-flex items-stretch gap-1 p-1 bg-[#F1F5F9] rounded-lg w-full md:w-auto shrink-0">
          <button
            type="button"
            onClick={() => {
              setUseCustomMode(false);
              resetEvaluation();
            }}
            className={`px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors flex items-center justify-center text-center leading-tight cursor-pointer ${
              !useCustomMode ? "bg-white text-[#0F172A] shadow-sm" : "text-[#475569] hover:text-[#0F172A]"
            }`}
          >
            A1.1 Curriculum Phrases
          </button>
          <button
            type="button"
            onClick={() => {
              setUseCustomMode(true);
              resetEvaluation();
            }}
            className={`px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors flex items-center justify-center text-center leading-tight cursor-pointer ${
              useCustomMode ? "bg-white text-[#0F172A] shadow-sm" : "text-[#475569] hover:text-[#0F172A]"
            }`}
          >
            Custom German Text
          </button>
        </div>
      </div>

      {/* Two-Zone Speaking Stage & Evaluation Deck */}
      <section
        data-note-anchor="pronunciation-stage"
        data-anchor-label="Speaking Check & Mic Evaluator"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* Left Interactive Stage (7 cols) */}
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 space-y-6">
          {!useCustomMode ? (
            <div className="space-y-2">
              <label htmlFor="phrase-select" className="block text-xs font-medium text-[#475569]">
                Select A1.1 Target Phrase
              </label>
              <select
                id="phrase-select"
                value={selectedPhrase.id}
                onChange={(e) => {
                  setSelectedPhraseId(e.target.value);
                  resetEvaluation();
                }}
                className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 text-sm font-medium text-[#0F172A]"
              >
                {units.map((u) => (
                  <optgroup key={u.id} label={`Unit ${u.number} · ${u.titleDe}`}>
                    {u.phrases.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.de} — ({p.en})
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
          ) : (
            <div className="space-y-2">
              <label htmlFor="custom-german-input" className="block text-xs font-medium text-[#475569]">
                Type Any German Word or Sentence to Hear & Practice
              </label>
              <input
                id="custom-german-input"
                type="text"
                value={customPhrase}
                onChange={(e) => setCustomPhrase(e.target.value)}
                placeholder="e.g. Guten Morgen, ich möchte ein Brötchen."
                className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-4 py-2.5 text-sm text-[#0F172A]"
              />
            </div>
          )}

          {/* Target Display with Real-Time Word Match Highlighting */}
          <div className="py-6 border-y border-[#E2E8F0] space-y-3 min-w-0">
            <div className="flex flex-wrap items-baseline gap-1.5 sm:gap-2" data-lang="de">
              {targetWords.map((word, idx) => {
                const normalized = normalizeGermanWord(word);
                const matchedLive = liveTranscriptWords.includes(normalized);
                const evalWord = evaluation?.wordFeedback?.find(
                  (w) => normalizeGermanWord(w.word) === normalized
                );

                let wordClass = "text-[#0F172A] hover:bg-[#F1F5F9]";
                if (isRecording && matchedLive) {
                  wordClass = "bg-[#ECFDF5] text-[#047857]";
                } else if (evalWord?.status === "accurate") {
                  wordClass = "bg-[#ECFDF5] text-[#047857]";
                } else if (evalWord?.status === "close") {
                  wordClass = "bg-[#FEF3C7] text-[#B45309]";
                } else if (evalWord?.status === "needs_work") {
                  wordClass = "bg-[#FEF2F2] text-[#B91C1C]";
                }

                return (
                  <button
                    key={`${word}-${idx}`}
                    type="button"
                    onClick={() => onSpeak(normalized)}
                    className={`px-2 py-1 rounded-lg text-xl sm:text-3xl font-semibold transition-colors cursor-pointer break-words text-left ${wordClass}`}
                    title="Click to hear this single word"
                  >
                    {word}
                  </button>
                );
              })}
            </div>

            {!useCustomMode && (
              <div className="space-y-1">
                <p className="text-sm text-[#475569]">{selectedPhrase.en}</p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[#64748B] break-words">
                  <span>{selectedPhrase.ipa}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedPhrase.syllables}</span>
                </div>
              </div>
            )}
          </div>

          {/* Native Reference Audio + Recording Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => onSpeak(targetDe, "normal")}
                disabled={!targetDe || (isLoadingAudio && activeText === targetDe)}
                className="inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-2.5 min-h-[42px] rounded-lg bg-[#0F172A] text-white text-xs font-medium hover:bg-[#1E293B] transition-colors text-center leading-tight cursor-pointer disabled:opacity-50"
              >
                <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isLoadingAudio && activeText === targetDe ? "Synthesizing..." : "Hear Native (1.0x)"}</span>
              </button>

              <button
                type="button"
                onClick={() => onSpeak(targetDe, "slow")}
                disabled={!targetDe}
                className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2.5 min-h-[42px] rounded-lg border border-[#E2E8F0] bg-white text-[#0F172A] text-xs font-medium hover:bg-[#F8FAFC] transition-colors text-center leading-tight cursor-pointer disabled:opacity-50"
              >
                <Snail className="w-4 h-4 text-[#475569] shrink-0" aria-hidden="true" />
                <span>Slow 0.75x</span>
              </button>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              {!isRecording ? (
                <button
                  type="button"
                  onClick={startRecording}
                  disabled={!targetDe || isEvaluating}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-lg bg-[#1D4ED8] text-white text-xs font-medium hover:bg-[#1E40AF] transition-colors text-center leading-tight cursor-pointer disabled:opacity-50"
                >
                  <Mic className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{isEvaluating ? "Evaluating..." : "Speak & Evaluate"}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStop}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-lg bg-[#DC2626] text-white text-xs font-medium hover:bg-[#B91C1C] transition-colors text-center leading-tight cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                  <span>Stop & Grade</span>
                </button>
              )}

              {(evaluation || liveTranscript) && !isRecording && (
                <button
                  type="button"
                  onClick={resetEvaluation}
                  aria-label="Reset evaluation"
                  className="p-2.5 min-h-[42px] rounded-lg border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Live Speech Recognition & Microphone Level Meter */}
          {(isRecording || liveTranscript) && (
            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[#475569]">
                <span>{isRecording ? "Listening live (German de-DE)..." : "Live browser transcript"}</span>
                {isRecording && (
                  <div className="w-28 h-2 bg-[#E2E8F0] rounded-full overflow-hidden" aria-label="Microphone input level">
                    <div
                      className="h-full bg-[#1D4ED8] transition-transform duration-75 origin-left"
                      style={{ transform: `scaleX(${Math.max(0.08, micLevel)})` }}
                    />
                  </div>
                )}
              </div>
              <p className="text-sm font-medium text-[#0F172A]">
                {liveTranscript || "Speak clearly into your microphone..."}
              </p>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2.5 bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] rounded-lg p-4 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {/* On-Device Whisper Small German STT Controls */}
          <div className="pt-4 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#0F172A]">
                <Cpu className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                <span>On-Device Speech AI</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[#475569]">
                  Whisper Small ({whisperStatus.backend ? whisperStatus.backend.toUpperCase() : "WebGPU / WASM"})
                </span>
              </div>
              <p className="text-[11px] text-[#64748B] break-words">
                {whisperStatus.error
                  ? whisperStatus.error
                  : whisperStatus.state === "downloading"
                  ? `${whisperStatus.statusDetail} (${whisperStatus.progressPercent}%)`
                  : whisperStatus.cached || whisperStatus.state === "ready"
                  ? "Local German model cached — transcripts run on your device before Gemini phoneme tips."
                  : "Optional ~250 MB browser download for higher umlaut & word-level German accuracy."}
              </p>
              {whisperStatus.state === "downloading" && (
                <div className="w-full sm:w-64 h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden mt-1.5">
                  <div
                    className="h-full bg-[#1D4ED8] transition-transform duration-150 origin-left"
                    style={{
                      transform: `scaleX(${Math.max(0.05, whisperStatus.progressPercent / 100)})`,
                    }}
                  />
                </div>
              )}
            </div>

            {whisperStatus.cached || whisperStatus.state === "ready" ? (
              <button
                type="button"
                onClick={clearWhisperCache}
                disabled={isRecording || isEvaluating}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Clear Whisper Cache</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  loadWhisperModel().catch(() => {});
                }}
                disabled={whisperStatus.state === "downloading" || whisperStatus.state === "checking"}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#0F172A] hover:border-[#1D4ED8] hover:bg-[#EFF6FF] transition-colors shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                <span className="tabular-nums">
                  {whisperStatus.state === "downloading"
                    ? `Loading ${whisperStatus.progressPercent}%`
                    : "Load Whisper Small (~250 MB)"}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Right Evaluation & Phonetic Guidance Deck (5 cols) */}
        <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5">
          {isEvaluating ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-semibold text-[#0F172A]">Analyzing German articulation...</p>
              <p className="text-xs text-[#475569]">Checking vowel length, umlauts, and consonant clarity</p>
            </div>
          ) : evaluation ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
                <div>
                  <p className="text-xs text-[#475569]">Articulation Clarity</p>
                  <p className="text-3xl font-semibold text-[#0F172A] font-mono tabular-nums">
                    {evaluation.overallScore}%
                  </p>
                  {evaluationSource && (
                    <p className="text-[11px] text-[#64748B] mt-1">
                      {evaluationSource === "whisper_gemini"
                        ? "Local Whisper Small + Gemini Phoneme Coach"
                        : evaluationSource === "whisper_local"
                        ? "Local Whisper Small (Offline Mode)"
                        : evaluationSource === "gemini_audio"
                        ? "Gemini Phoneme Coach"
                        : "Browser Speech Check (Offline)"}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                      evaluation.overallScore >= 80
                        ? "text-[#047857]"
                        : evaluation.overallScore >= 60
                        ? "text-[#B45309]"
                        : "text-[#B91C1C]"
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {evaluation.overallScore >= 80
                        ? "Clear & Natural"
                        : evaluation.overallScore >= 60
                        ? "Understandable"
                        : "Needs Another Pass"}
                    </span>
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-medium text-[#475569]">What Was Heard</p>
                <p className="text-sm font-semibold text-[#0F172A]">
                  {evaluation.transcribedText || "—"}
                </p>
                <p className="text-xs text-[#475569] leading-relaxed">{evaluation.claritySummary}</p>
              </div>

              {evaluation.wordFeedback?.length > 0 && (
                <div className="space-y-2 pt-3 border-t border-[#E2E8F0]">
                  <p className="text-xs font-medium text-[#475569]">Word-by-Word Breakdown</p>
                  <div className="space-y-2">
                    {evaluation.wordFeedback.map((wf, idx) => (
                      <div key={idx} className="flex items-start justify-between gap-3 text-xs">
                        <div>
                          <span className="font-semibold text-[#0F172A]">{wf.word}</span>
                          {wf.note && <p className="text-[#475569] mt-0.5">{wf.note}</p>}
                        </div>
                        <span
                          className={`font-medium shrink-0 ${
                            wf.status === "accurate"
                              ? "text-[#047857]"
                              : wf.status === "close"
                              ? "text-[#B45309]"
                              : "text-[#B91C1C]"
                          }`}
                        >
                          {wf.status === "accurate"
                            ? "Accurate"
                            : wf.status === "close"
                            ? "Close"
                            : "Refine"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {evaluation.phonemeInsights?.length > 0 && (
                <div className="space-y-2 pt-3 border-t border-[#E2E8F0]">
                  <p className="text-xs font-medium text-[#475569]">Articulation Tips</p>
                  <div className="space-y-2">
                    {evaluation.phonemeInsights.map((pi, idx) => (
                      <div key={idx} className="text-xs leading-relaxed">
                        <span className="font-mono font-semibold text-[#1D4ED8]">{pi.sound}</span>
                        <span className="text-[#475569]"> — {pi.tip}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {evaluation.nextStep && (
                <p className="text-xs text-[#0F172A] pt-3 border-t border-[#E2E8F0]">
                  <span className="font-semibold">Next try: </span>
                  {evaluation.nextStep}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {!waveImgFailed ? (
                <div className="rounded-lg overflow-hidden border border-[#E2E8F0] h-40">
                  <img
                    src="/src/assets/images/phonetics_sound_wave_1796448384815.jpg"
                    alt="Minimalist acoustic wave resonance diagram"
                    referrerPolicy="no-referrer"
                    onError={() => setWaveImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : null}

              <div className="space-y-2">
                <h3 className="text-base font-semibold text-[#0F172A]">How Articulation Evaluation Works</h3>
                <p className="text-xs text-[#475569] leading-relaxed">
                  1. Listen at 1.0x or 0.75x slow speed to lock in vowel length and stress.
                </p>
                <p className="text-xs text-[#475569] leading-relaxed">
                  2. Click <span className="font-semibold text-[#0F172A]">Speak & Evaluate</span>—live speech recognition highlights matched words as you speak.
                </p>
                <p className="text-xs text-[#475569] leading-relaxed">
                  3. Click <span className="font-semibold text-[#0F172A]">Stop & Grade</span> for AI phoneme feedback on umlauts, ch, r, and word stress.
                </p>
              </div>

              {!useCustomMode && (
                <div className="pt-3 border-t border-[#E2E8F0] space-y-1">
                  <p className="text-xs font-semibold text-[#0F172A]">Target Sound Tip</p>
                  <p className="text-xs text-[#475569] leading-relaxed">{selectedPhrase.phoneticTip}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Core A1.1 German Phoneme Drills */}
      <section
        data-note-anchor="pronunciation-drills"
        data-anchor-label="Essential Sound Drills"
        className="space-y-4"
      >
        <div>
          <h2 className="text-xl font-semibold text-[#0F172A]">Essential A1.1 Sound Drills</h2>
          <p className="text-xs text-[#475569] mt-1">
            Click any German sample word below to hear isolated native articulation
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {A1_1_PHONEME_DRILLS.map((drill) => (
            <div key={drill.id} className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-[#0F172A]">{drill.title}</h3>
                  <p className="text-xs font-mono text-[#1D4ED8] mt-0.5">
                    {drill.symbol} · {drill.ipa}
                  </p>
                </div>
              </div>

              <p className="text-xs text-[#334155] leading-relaxed">{drill.mouthGuide}</p>
              <p className="text-xs text-[#64748B] leading-relaxed">{drill.contrastNote}</p>

              <div className="pt-3 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 gap-2">
                {drill.sampleWords.map((sw) => {
                  const active = activeText === sw.de;
                  return (
                    <button
                      key={sw.de}
                      type="button"
                      onClick={() => onSpeak(sw.de)}
                      className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border text-left transition-colors cursor-pointer min-w-0 ${
                        active
                          ? "bg-[#EFF6FF] border-[#1D4ED8] text-[#0F172A]"
                          : "bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A] hover:border-[#94A3B8]"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold leading-snug break-words" data-lang="de">{sw.de}</p>
                        <p className="text-[11px] text-[#475569] leading-snug break-words mt-0.5">
                          <span className="font-mono">{sw.ipa}</span> · {sw.en}
                        </p>
                      </div>
                      <Volume2 className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
