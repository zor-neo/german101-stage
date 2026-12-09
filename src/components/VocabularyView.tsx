import { useMemo, useState } from "react";
import { Check, Search, Volume2, Download, Upload, RotateCcw } from "lucide-react";
import type { GrammaticalGender, LearnerProgress, LexiconEntry } from "../types/curriculum";
import { getGenderLabel } from "../utils/genderStyles";

interface VocabularyViewProps {
  lexicon: LexiconEntry[];
  progress: LearnerProgress;
  activeText: string | null;
  onSpeak: (text: string, speed?: "normal" | "slow") => void;
  onToggleMastered: (wordId: string) => void;
  onExportJson: () => string;
  onImportJson: (text: string) => boolean;
  onResetProgress: () => void;
}

export function VocabularyView({
  lexicon,
  progress,
  activeText,
  onSpeak,
  onToggleMastered,
  onExportJson,
  onImportJson,
  onResetProgress,
}: VocabularyViewProps) {
  const [search, setSearch] = useState("");
  const [genderFilter, setGenderFilter] = useState<"all" | GrammaticalGender>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [backupMessage, setBackupMessage] = useState<string | null>(null);

  const categories = useMemo(
    () => Array.from(new Set(lexicon.map((w) => w.category))),
    [lexicon]
  );

  const filteredWords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lexicon.filter((item) => {
      const matchesGender = genderFilter === "all" || item.gender === genderFilter;
      const matchesCategory = categoryFilter === "all" || item.category === categoryFilter;
      const matchesQuery =
        !q ||
        item.word.toLowerCase().includes(q) ||
        item.en.toLowerCase().includes(q) ||
        (item.article ?? "").toLowerCase().includes(q);
      return matchesGender && matchesCategory && matchesQuery;
    });
  }, [categoryFilter, genderFilter, lexicon, search]);

  const handleDownloadBackup = () => {
    const json = onExportJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sprachwerk-a1-progress.json";
    a.click();
    URL.revokeObjectURL(url);
    setBackupMessage("Progress exported to sprachwerk-a1-progress.json.");
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      const ok = onImportJson(text);
      setBackupMessage(ok ? "Progress restored from backup file." : "Invalid backup file format.");
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="space-y-8" data-view-root="vocabulary">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <p className="text-xs text-[#475569]">
            A1.1 Core Lexicon · {progress.masteredWordIds.length} of {lexicon.length} mastered
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#0F172A]">
            Vocabulary & Gender Studio
          </h1>
        </div>

        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 w-full lg:w-auto">
          <div className="relative w-full sm:w-52">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search German or English..."
              aria-label="Search vocabulary"
              className="pl-9 pr-3 py-2 bg-white border border-[#E2E8F0] rounded-lg text-xs text-[#0F172A] w-full"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="w-full sm:w-auto px-3 py-2 bg-white border border-[#E2E8F0] rounded-lg text-xs text-[#0F172A] cursor-pointer"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div
            className="grid grid-cols-4 sm:inline-flex items-stretch gap-1 p-1 bg-[#F1F5F9] rounded-lg w-full sm:w-auto"
            role="group"
            aria-label="Filter by gender"
          >
            {(
              [
                { id: "all", label: "All" },
                { id: "m", label: "M · der" },
                { id: "f", label: "F · die" },
                { id: "n", label: "N · das" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setGenderFilter(f.id)}
                className={`px-2 sm:px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors flex items-center justify-center text-center leading-tight cursor-pointer ${
                  genderFilter === f.id
                    ? "bg-white text-[#0F172A] shadow-sm"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filteredWords.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-[#0F172A]">No matching A1.1 words found</p>
          <p className="text-xs text-[#475569]">Try clearing your search term or selecting All genders.</p>
        </div>
      ) : (
        <div
          data-note-anchor="vocabulary-lexicon"
          data-anchor-label="A1.1 Core Lexicon"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {filteredWords.map((entry) => {
            const mastered = progress.masteredWordIds.includes(entry.id);
            const fullNoun = `${entry.article ?? ""} ${entry.word}`.trim();
            const isActive = activeText === fullNoun || activeText === entry.exampleDe;

            return (
              <article
                key={entry.id}
                className={`bg-white border rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors ${
                  isActive ? "border-[#1D4ED8]" : "border-[#E2E8F0]"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span
                      className={`font-semibold ${
                        entry.gender === "m"
                          ? "text-[#0369A1]"
                          : entry.gender === "f"
                          ? "text-[#B91C1C]"
                          : entry.gender === "n"
                          ? "text-[#047857]"
                          : "text-[#B45309]"
                      }`}
                    >
                      {getGenderLabel(entry.gender)}
                    </span>
                    <span className="text-[#64748B]">{entry.category}</span>
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-xl font-semibold text-[#0F172A]" data-lang="de">{fullNoun}</h2>
                      <p className="text-sm text-[#475569]">{entry.en}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSpeak(fullNoun)}
                      aria-label={`Hear ${fullNoun}`}
                      className="p-2 rounded-lg border border-[#E2E8F0] text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer shrink-0"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="text-xs text-[#64748B] space-y-1">
                    <p>
                      <span className="font-mono">{entry.ipa}</span> · Plural: {entry.plural}
                    </p>
                    <p>{entry.genderRule}</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E2E8F0] space-y-3">
                  <button
                    type="button"
                    onClick={() => onSpeak(entry.exampleDe)}
                    className="text-left text-xs text-[#334155] hover:text-[#1D4ED8] cursor-pointer block"
                  >
                    <span className="font-medium text-[#0F172A]" data-lang="de">{entry.exampleDe}</span>
                    <span className="block text-[#64748B]">{entry.exampleEn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleMastered(entry.id)}
                    className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      mastered
                        ? "bg-[#ECFDF5] border-[#059669]/30 text-[#047857]"
                        : "bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A] hover:bg-[#F1F5F9]"
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{mastered ? "Mastered" : "Mark as Mastered"}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Local Progress Backup & Future Scalability Controls */}
      <section
        data-note-anchor="vocabulary-backup"
        data-anchor-label="Progress & JSON Backup"
        className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="space-y-1 min-w-0">
          <h3 className="text-sm font-semibold text-[#0F172A]">Local Progress & Portable Backup</h3>
          <p className="text-xs text-[#475569]">
            Progress saves automatically in this browser. Export a JSON snapshot anytime before upgrading modules.
          </p>
          {backupMessage && <p className="text-xs font-medium text-[#047857] pt-1">{backupMessage}</p>}
        </div>

        <div className="grid grid-cols-3 sm:flex items-stretch gap-2 w-full md:w-auto shrink-0">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 min-h-[40px] rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] text-center leading-tight cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Export JSON</span>
          </button>

          <label className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 min-h-[40px] rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] text-center leading-tight cursor-pointer">
            <Upload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Import JSON</span>
            <input type="file" accept="application/json" onChange={handleImportFile} className="sr-only" />
          </label>

          <button
            type="button"
            onClick={() => {
              onResetProgress();
              setBackupMessage("Local progress reset to initial A1.1 state.");
            }}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 min-h-[40px] rounded-lg border border-[#FECACA] bg-white text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] text-center leading-tight cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </section>
    </div>
  );
}
