import { useCallback, useState } from "react";
import { A1_1_LEXICON, A1_1_UNITS } from "./data/a1_1_curriculum";
import type { PhraseItem, StickyNoteRecord, StudioView } from "./types/curriculum";
import { useGermanPronunciation } from "./hooks/useGermanSpeechEngine";
import { useLearnerProgress } from "./hooks/useLearnerProgress";
import { useStickyNotes } from "./hooks/useStickyNotes";
import { AudioControlsBar } from "./components/AudioControlsBar";
import { CurriculumView } from "./components/CurriculumView";
import { GrammarLabView, type GrammarLabTab } from "./components/GrammarLabView";
import { AlphabetArticulationView } from "./components/AlphabetArticulationView";
import { PronunciationStudioView } from "./components/PronunciationStudioView";
import { VocabularyView } from "./components/VocabularyView";
import { ExamGuideView } from "./components/ExamGuideView";
import { GlobalWordInspector } from "./components/GlobalWordInspector";
import { UnicodeNotesLayer } from "./components/UnicodeNotesLayer";
import { SavedNotesDrawer } from "./components/SavedNotesDrawer";

export default function App() {
  const [activeView, setActiveView] = useState<StudioView>("curriculum");
  const [selectedUnitId, setSelectedUnitId] = useState<string>(A1_1_UNITS[0].id);
  const [grammarTab, setGrammarTab] = useState<GrammarLabTab>("articles");
  const [practicePhrase, setPracticePhrase] = useState<PhraseItem | null>(null);
  const [practiceCustomWord, setPracticeCustomWord] = useState<string | null>(null);

  const [isNotesDrawerOpen, setIsNotesDrawerOpen] = useState(false);
  const [externalViewNote, setExternalViewNote] = useState<StickyNoteRecord | null>(null);
  const [externalEditNote, setExternalEditNote] = useState<StickyNoteRecord | null>(null);
  const [highlightedNoteId, setHighlightedNoteId] = useState<string | null>(null);
  const [openCreateNonce, setOpenCreateNonce] = useState(0);

  const {
    progress,
    markExerciseComplete,
    toggleUnitComplete,
    toggleMasteredWord,
    recordPronunciationScore,
    updateAudioSettings,
    exportProgressJson,
    importProgressJson,
    resetProgress,
  } = useLearnerProgress();

  const {
    notes,
    upsertNote,
    deleteNote,
    exportNotesJson,
    importNotesJson,
  } = useStickyNotes();

  const {
    speak,
    activeText,
    isLoading,
    notice,
    clearNotice,
    piperStatus,
    preloadPiper,
    clearPiperCache,
  } = useGermanPronunciation();

  const handleSpeak = (text: string, speedOverride?: "normal" | "slow") => {
    speak(text, {
      speed: speedOverride ?? progress.playbackSpeed,
      engine: progress.audioEngine,
      voiceName: progress.voiceName,
    });
  };

  const handleOpenPracticeForPhrase = (phrase: PhraseItem) => {
    setPracticeCustomWord(null);
    setPracticePhrase(phrase);
    setActiveView("pronunciation");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenPracticeForWord = (word: string) => {
    setPracticePhrase(null);
    setPracticeCustomWord(word);
    setActiveView("pronunciation");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleJumpToNote = useCallback((note: StickyNoteRecord) => {
    setActiveView(note.view);
    if (note.view === "curriculum" && note.subContext) {
      setSelectedUnitId(note.subContext);
    } else if (note.view === "grammar") {
      if (note.subContext === "articles" || note.subContext === "syntax" || note.subContext === "reference") {
        setGrammarTab(note.subContext);
      } else if (
        note.anchorId === "grammar-v2-builder" ||
        note.anchorId === "grammar-verbs" ||
        note.anchorId === "grammar-prefixes" ||
        note.anchorId === "grammar-prepositions" ||
        note.anchorId === "grammar-blueprints"
      ) {
        setGrammarTab("syntax");
      } else if (
        note.anchorId === "grammar-clocks" ||
        note.anchorId === "grammar-numbers" ||
        note.anchorId === "grammar-colors" ||
        note.anchorId === "grammar-opposites"
      ) {
        setGrammarTab("reference");
      } else {
        setGrammarTab("articles");
      }
    }
    setHighlightedNoteId(note.id);

    window.setTimeout(() => {
      const anchorEl =
        document.querySelector(`[data-note-anchor="${note.anchorId}"]`) ??
        document.querySelector("main");
      if (anchorEl) {
        const rect = anchorEl.getBoundingClientRect();
        const usableHeight = Math.max(48, rect.height - 52);
        const pinOffset = 12 + (note.normalizedSlot / 8) * usableHeight;
        const absTop = window.scrollY + rect.top + pinOffset - 180;
        window.scrollTo({ top: Math.max(0, absTop), behavior: "smooth" });
      }
      window.setTimeout(() => {
        setHighlightedNoteId((curr) => (curr === note.id ? null : curr));
      }, 2800);
    }, 120);
  }, []);

  const currentSubContext =
    activeView === "curriculum"
      ? selectedUnitId
      : activeView === "grammar"
        ? grammarTab
        : undefined;

  return (
    <div id="notes-pin-root" className="relative min-h-screen w-full max-w-full overflow-x-clip overscroll-x-none flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Top Bar Contract: Zone 1 (Wordmark) — Zone 2 (Nav Links) — Zone 3 (1 Primary Action) */}
      <header className="bg-white border-b border-[#E2E8F0]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveView("curriculum");
            }}
            className="text-xl font-bold tracking-tight text-[#0F172A] font-display whitespace-nowrap shrink-0"
          >
            SprachWerk
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium" aria-label="Primary">
            {(
              [
                { id: "curriculum", label: "Curriculum" },
                { id: "grammar", label: "Grammar Lab" },
                { id: "alphabet", label: "Alphabet" },
                { id: "vocabulary", label: "Vocabulary" },
                { id: "exam", label: "Exam Guide" },
              ] as const
            ).map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? "border-[#1D4ED8] text-[#0F172A]"
                      : "border-transparent text-[#475569] hover:text-[#0F172A]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setActiveView("pronunciation")}
              className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Speaking Check
            </button>
          </div>
        </div>

        {/* Mobile navigation grid (zero horizontal overflow, uniform button widths) */}
        <nav
          className="md:hidden border-t border-[#F1F5F9] px-3 py-2 grid grid-cols-3 gap-1.5 text-xs font-medium"
          aria-label="Mobile navigation"
        >
          {(
            [
              { id: "curriculum", label: "Curriculum" },
              { id: "grammar", label: "Grammar Lab" },
              { id: "alphabet", label: "Alphabet" },
              { id: "vocabulary", label: "Vocabulary" },
              { id: "exam", label: "Exam Guide" },
              { id: "pronunciation", label: "Speaking" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveView(item.id)}
              className={`min-h-[38px] px-2 py-1.5 rounded-lg text-center leading-tight flex items-center justify-center transition-colors cursor-pointer ${
                activeView === item.id
                  ? "bg-[#EFF6FF] text-[#1D4ED8] font-semibold border border-[#BFDBFE]"
                  : "bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0] hover:text-[#0F172A]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="flex-1 min-w-0 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 sm:space-y-8">
        <AudioControlsBar
          progress={progress}
          onUpdateSettings={updateAudioSettings}
          notice={notice}
          onDismissNotice={clearNotice}
          piperStatus={piperStatus}
          onPreloadPiper={() => {
            preloadPiper().catch(() => {});
          }}
          onClearPiperCache={clearPiperCache}
          notesCount={notes.length}
          onOpenNotesDrawer={() => setIsNotesDrawerOpen(true)}
        />

        {activeView === "curriculum" && (
          <CurriculumView
            units={A1_1_UNITS}
            lexiconCount={A1_1_LEXICON.length}
            selectedUnitId={selectedUnitId}
            onSelectUnit={setSelectedUnitId}
            progress={progress}
            activeText={activeText}
            isLoadingAudio={isLoading}
            onSpeak={handleSpeak}
            onPracticePhrase={handleOpenPracticeForPhrase}
            onCompleteExercise={markExerciseComplete}
            onToggleUnitComplete={toggleUnitComplete}
            onOpenGrammarLab={() => {
              setActiveView("grammar");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onOpenVocabulary={() => {
              setActiveView("vocabulary");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onOpenPronunciation={() => {
              setActiveView("pronunciation");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}

        {activeView === "grammar" && (
          <GrammarLabView
            lexicon={A1_1_LEXICON}
            onSpeak={handleSpeak}
            activeTab={grammarTab}
            onTabChange={setGrammarTab}
          />
        )}

        {activeView === "alphabet" && (
          <AlphabetArticulationView
            activeText={activeText}
            isLoadingAudio={isLoading}
            onSpeak={handleSpeak}
            onPracticeWord={(word) => handleOpenPracticeForWord(word)}
          />
        )}

        {activeView === "pronunciation" && (
          <PronunciationStudioView
            key={`${practicePhrase?.id ?? "default"}-${practiceCustomWord ?? ""}`}
            units={A1_1_UNITS}
            initialPhrase={practicePhrase}
            initialCustomWord={practiceCustomWord}
            progress={progress}
            activeText={activeText}
            isLoadingAudio={isLoading}
            onSpeak={handleSpeak}
            onScoreRecorded={recordPronunciationScore}
          />
        )}

        {activeView === "vocabulary" && (
          <VocabularyView
            lexicon={A1_1_LEXICON}
            progress={progress}
            activeText={activeText}
            onSpeak={handleSpeak}
            onToggleMastered={toggleMasteredWord}
            onExportJson={exportProgressJson}
            onImportJson={importProgressJson}
            onResetProgress={resetProgress}
          />
        )}

        {activeView === "exam" && (
          <ExamGuideView
            onSpeak={handleSpeak}
            onPracticeText={(phrase) => handleOpenPracticeForWord(phrase)}
            onNavigate={(view) => {
              setActiveView(view);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}
      </main>

      <footer className="border-t border-[#E2E8F0] bg-white mt-12">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#64748B]">
          <span>SprachWerk · German CEFR A1.1 Foundation Studio</span>
          <span>Study Streak: {progress.streakDays} day{progress.streakDays === 1 ? "" : "s"} · Local browser sync active</span>
        </div>
      </footer>

      <GlobalWordInspector
        enabled={progress.wordLookupEnabled}
        autoSpeak={progress.wordLookupAutoSpeak}
        onToggleAutoSpeak={() =>
          updateAudioSettings({ wordLookupAutoSpeak: !progress.wordLookupAutoSpeak })
        }
        onSpeakDe={(text, speed) => handleSpeak(text, speed)}
      />

      <UnicodeNotesLayer
        activeView={activeView}
        subContext={currentSubContext}
        notes={notes}
        onUpsertNote={upsertNote}
        onDeleteNote={deleteNote}
        externalViewNote={externalViewNote}
        onClearExternalView={() => setExternalViewNote(null)}
        externalEditNote={externalEditNote}
        onClearExternalEdit={() => setExternalEditNote(null)}
        highlightedNoteId={highlightedNoteId}
        openCreateNonce={openCreateNonce}
      />

      <SavedNotesDrawer
        isOpen={isNotesDrawerOpen}
        onClose={() => setIsNotesDrawerOpen(false)}
        notes={notes}
        activeView={activeView}
        onJumpToNote={handleJumpToNote}
        onOpenNote={(note) => {
          setActiveView(note.view);
          if (note.view === "curriculum" && note.subContext) {
            setSelectedUnitId(note.subContext);
          } else if (
            note.view === "grammar" &&
            (note.subContext === "articles" || note.subContext === "syntax" || note.subContext === "reference")
          ) {
            setGrammarTab(note.subContext);
          }
          setExternalViewNote(note);
        }}
        onEditNote={(note) => {
          setActiveView(note.view);
          if (note.view === "curriculum" && note.subContext) {
            setSelectedUnitId(note.subContext);
          } else if (
            note.view === "grammar" &&
            (note.subContext === "articles" || note.subContext === "syntax" || note.subContext === "reference")
          ) {
            setGrammarTab(note.subContext);
          }
          setExternalEditNote(note);
        }}
        onDeleteNote={deleteNote}
        onCreateNoteHere={() => setOpenCreateNonce((n) => n + 1)}
        onExportNotesJson={exportNotesJson}
        onImportNotesJson={importNotesJson}
      />
    </div>
  );
}
