import { useMemo, useState } from "react";
import { Bookmark, Download, MapPin, Pencil, Plus, Search, Trash2, Upload, X } from "lucide-react";
import type { StickyNoteRecord, StudioView } from "../types/curriculum";

interface SavedNotesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  notes: StickyNoteRecord[];
  activeView: StudioView;
  onJumpToNote: (note: StickyNoteRecord) => void;
  onOpenNote: (note: StickyNoteRecord) => void;
  onEditNote: (note: StickyNoteRecord) => void;
  onDeleteNote: (noteId: string) => void;
  onCreateNoteHere: () => void;
  onExportNotesJson: () => string;
  onImportNotesJson: (jsonText: string) => { ok: boolean; count: number };
}

const VIEW_LABELS: Record<StudioView, string> = {
  curriculum: "Curriculum",
  grammar: "Grammar Lab",
  alphabet: "Alphabet",
  pronunciation: "Speaking Check",
  vocabulary: "Vocabulary",
  exam: "Exam Guide",
};

function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  } catch {
    return "";
  }
}

export function SavedNotesDrawer({
  isOpen,
  onClose,
  notes,
  activeView,
  onJumpToNote,
  onOpenNote,
  onEditNote,
  onDeleteNote,
  onCreateNoteHere,
  onExportNotesJson,
  onImportNotesJson,
}: SavedNotesDrawerProps) {
  const [search, setSearch] = useState("");
  const [scope, setScope] = useState<"all" | "current">("all");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((n) => {
      if (scope === "current" && n.view !== activeView) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.body.toLowerCase().includes(q) ||
        n.anchorLabel.toLowerCase().includes(q) ||
        VIEW_LABELS[n.view].toLowerCase().includes(q)
      );
    });
  }, [notes, scope, activeView, search]);

  if (!isOpen) return null;

  const handleExport = () => {
    const json = onExportNotesJson();
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sprachwerk-unicode-notes.json";
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage(`Exported ${notes.length} note(s) with full Unicode preservation.`);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      const res = onImportNotesJson(content);
      setStatusMessage(
        res.ok
          ? `Imported ${res.count} note(s) cleanly.`
          : "Could not read notes JSON file."
      );
    };
    reader.readAsText(file, "utf-8");
    e.target.value = "";
  };

  return (
    <div
      data-note-ui="true"
      className="fixed inset-0 z-50 bg-[#0F172A]/35 backdrop-blur-[1px] flex justify-end"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Saved Study Bookmarks & Unicode Notes"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white h-full border-l border-[#E2E8F0] shadow-2xl flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-[#1D4ED8] fill-[#DBEAFE] shrink-0" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#0F172A]">
                Saved Notes ({notes.length})
              </h2>
            </div>
            <p className="text-[11px] text-[#64748B] mt-0.5">
              Right-click (PC) or hold blank margin (mobile) to pin notes
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Saved Notes drawer"
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#E2E8F0]/60 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & View Scope */}
        <div className="p-4 border-b border-[#F1F5F9] space-y-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes (English, Deutsch, မြန်မာစာ)..."
                aria-label="Search saved notes"
                className="font-notes w-full pl-9 pr-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-xs text-[#0F172A]"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onCreateNoteHere();
              }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-medium hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New Note</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 bg-[#F1F5F9] rounded-lg">
            <button
              type="button"
              onClick={() => setScope("all")}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                scope === "all" ? "bg-white text-[#0F172A] shadow-sm" : "text-[#475569]"
              }`}
            >
              All Notes ({notes.length})
            </button>
            <button
              type="button"
              onClick={() => setScope("current")}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                scope === "current" ? "bg-white text-[#0F172A] shadow-sm" : "text-[#475569]"
              }`}
            >
              {VIEW_LABELS[activeView]} Only
            </button>
          </div>
        </div>

        {/* Notes List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {filteredNotes.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-2 border border-dashed border-[#E2E8F0] rounded-xl bg-[#F8FAFC]">
              <Bookmark className="w-6 h-6 text-[#94A3B8] mx-auto" aria-hidden="true" />
              <p className="text-sm font-medium text-[#0F172A]">
                {notes.length === 0 ? "No pinned study notes yet" : "No matching notes found"}
              </p>
              <p className="text-xs text-[#64748B] leading-relaxed">
                Right-click any blank area on desktop—or press and hold any blank area on mobile—to write Burmese, German, or English notes pinned right beside your study section.
              </p>
            </div>
          ) : (
            filteredNotes.map((note) => (
              <article
                key={note.id}
                className="bg-white border border-[#E2E8F0] hover:border-[#94A3B8] rounded-xl p-4 space-y-2.5 transition-colors"
              >
                <div className="flex items-start justify-between gap-2 text-[11px] text-[#475569]">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span className="font-semibold text-[#1D4ED8]">{VIEW_LABELS[note.view]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{note.anchorLabel}</span>
                  </div>
                  <span className="font-mono text-[#64748B] shrink-0">
                    {formatShortDate(note.updatedAt)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenNote(note);
                  }}
                  className="w-full text-left space-y-1.5 cursor-pointer group"
                >
                  {note.title && (
                    <h3 className="font-notes text-sm font-semibold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors break-words">
                      {note.title}
                    </h3>
                  )}

                  {note.body && (
                    <p className="font-notes text-[13px] text-[#334155] whitespace-pre-wrap break-words line-clamp-5">
                      {note.body}
                    </p>
                  )}
                </button>

                <div className="pt-2 border-t border-[#F1F5F9] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onJumpToNote(note);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#DBEAFE] text-xs font-medium transition-colors cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Jump to Bookmark</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onEditNote(note);
                      }}
                      aria-label="Edit note"
                      className="p-1.5 rounded-lg text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteNote(note.id)}
                      aria-label="Delete note"
                      className="p-1.5 rounded-lg text-[#64748B] hover:text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>

        {/* Footer JSON Backup */}
        <div className="p-4 border-t border-[#E2E8F0] bg-[#F8FAFC] space-y-2.5">
          {statusMessage && (
            <p className="text-[11px] font-medium text-[#047857]">{statusMessage}</p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export Notes JSON</span>
            </button>

            <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9] transition-colors cursor-pointer">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Import Notes JSON</span>
              <input
                type="file"
                accept="application/json"
                onChange={handleImport}
                className="sr-only"
              />
            </label>
          </div>
        </div>
      </aside>
    </div>
  );
}
