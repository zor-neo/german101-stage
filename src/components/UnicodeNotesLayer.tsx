import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Bookmark, Check, Pencil, Trash2, X } from "lucide-react";
import type { StickyNoteRecord, StudioView } from "../types/curriculum";
import { normalizeBookmarkSlot, type UpsertNoteInput } from "../hooks/useStickyNotes";
import { extractWordAtPoint } from "../utils/caretWordHit";

interface UnicodeNotesLayerProps {
  activeView: StudioView;
  subContext?: string;
  notes: StickyNoteRecord[];
  onUpsertNote: (input: UpsertNoteInput) => StickyNoteRecord | null;
  onDeleteNote: (noteId: string) => void;
  externalViewNote?: StickyNoteRecord | null;
  onClearExternalView?: () => void;
  externalEditNote: StickyNoteRecord | null;
  onClearExternalEdit: () => void;
  highlightedNoteId: string | null;
  openCreateNonce: number;
}

interface DraftModalState {
  id?: string;
  view: StudioView;
  subContext?: string;
  anchorId: string;
  anchorLabel: string;
  yRatio: number;
  normalizedSlot: number;
  title: string;
  body: string;
  createdAt?: string;
  updatedAt?: string;
}

interface ComputedPin {
  note: StickyNoteRecord;
  top: number;
  left: number;
  isWideGutter: boolean;
}

const INTERACTIVE_OR_UI_SELECTOR =
  "button, a, input, textarea, select, option, label, [role='button'], [role='tab'], [data-word-inspector], [data-note-ui], [data-no-note]";

function resolveAnchorTarget(target: Element, activeView: StudioView): {
  anchorEl: Element | null;
  anchorId: string;
  anchorLabel: string;
} {
  const explicit = target.closest("[data-note-anchor]");
  if (explicit) {
    return {
      anchorEl: explicit,
      anchorId: explicit.getAttribute("data-note-anchor") || `view-${activeView}`,
      anchorLabel: explicit.getAttribute("data-anchor-label") || "Study Section",
    };
  }

  const viewRoot = target.closest("[data-view-root]") ?? target.closest("main");
  return {
    anchorEl: viewRoot,
    anchorId: `view-${activeView}`,
    anchorLabel: "Workspace Canvas",
  };
}

function getPreviewSnippet(note: StickyNoteRecord): string {
  const source = note.title.trim() || note.body.trim();
  const firstLine = source.split(/\r?\n/)[0] ?? "";
  return firstLine.length > 22 ? `${firstLine.slice(0, 22)}…` : firstLine;
}

export function UnicodeNotesLayer({
  activeView,
  subContext,
  notes,
  onUpsertNote,
  onDeleteNote,
  externalViewNote,
  onClearExternalView,
  externalEditNote,
  onClearExternalEdit,
  highlightedNoteId,
  openCreateNonce,
}: UnicodeNotesLayerProps) {
  const [viewerNote, setViewerNote] = useState<StickyNoteRecord | null>(null);
  const [modalDraft, setModalDraft] = useState<DraftModalState | null>(null);
  const [pins, setPins] = useState<ComputedPin[]>([]);

  const viewerNoteRef = useRef<StickyNoteRecord | null>(null);
  viewerNoteRef.current = viewerNote;

  const modalDraftRef = useRef<DraftModalState | null>(null);
  modalDraftRef.current = modalDraft;

  const bodyTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const touchTimerRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number; target: EventTarget | null } | null>(null);
  const suppressClickUntilRef = useRef<number>(0);

  const visibleViewNotes = useMemo(
    () =>
      notes.filter((n) => {
        if (n.view !== activeView) return false;
        if (activeView === "curriculum" && n.subContext && subContext && n.subContext !== subContext) {
          // Only show notes anchored inside other units when viewing that unit; always show shared path/hero notes
          if (n.anchorId.startsWith("curriculum-unit-")) return false;
        }
        return true;
      }),
    [activeView, notes, subContext]
  );

  // Open clean paper reader when external view request arrives (e.g. tapping note in Saved Notes Drawer)
  useEffect(() => {
    if (!externalViewNote) return;
    setModalDraft(null);
    setViewerNote(externalViewNote);
    onClearExternalView?.();
  }, [externalViewNote, onClearExternalView]);

  // Open editor when external jump-to/edit request arrives (e.g. from Saved Notes Drawer)
  useEffect(() => {
    if (!externalEditNote) return;
    setViewerNote(null);
    setModalDraft({
      id: externalEditNote.id,
      view: externalEditNote.view,
      subContext: externalEditNote.subContext,
      anchorId: externalEditNote.anchorId,
      anchorLabel: externalEditNote.anchorLabel,
      yRatio: externalEditNote.yRatio,
      normalizedSlot: externalEditNote.normalizedSlot,
      title: externalEditNote.title,
      body: externalEditNote.body,
      createdAt: externalEditNote.createdAt,
      updatedAt: externalEditNote.updatedAt,
    });
    onClearExternalEdit();
  }, [externalEditNote, onClearExternalEdit]);

  // Ensure cursor + keyboard focus lands at end of note text whenever editor modal opens
  const isEditorOpen = modalDraft !== null;
  useEffect(() => {
    if (!isEditorOpen) return;
    const el = bodyTextareaRef.current;
    if (el && document.activeElement !== el && document.activeElement?.id !== "sticky-note-title") {
      el.focus();
      const len = el.value.length;
      el.setSelectionRange(len, len);
    }
  }, [isEditorOpen]);

  // Open new note anchored to current visible section when user clicks "+ New Note" in toolbar/drawer
  useEffect(() => {
    if (openCreateNonce <= 0) return;
    const firstAnchor = document.querySelector<HTMLElement>("main [data-note-anchor]") ??
      document.querySelector<HTMLElement>("main");
    const anchorId = firstAnchor?.getAttribute("data-note-anchor") || `view-${activeView}`;
    const anchorLabel = firstAnchor?.getAttribute("data-anchor-label") || "Study Section";
    setModalDraft({
      view: activeView,
      subContext,
      anchorId,
      anchorLabel,
      yRatio: 0.15,
      normalizedSlot: normalizeBookmarkSlot(0.15),
      title: "",
      body: "",
    });
  }, [openCreateNonce, activeView, subContext]);

  const saveAndCloseModal = useCallback(() => {
    const current = modalDraftRef.current;
    if (!current) return;
    onUpsertNote({
      id: current.id,
      view: current.view,
      subContext: current.subContext,
      anchorId: current.anchorId,
      anchorLabel: current.anchorLabel,
      yRatio: current.yRatio,
      title: current.title,
      body: current.body,
    });
    setModalDraft(null);
  }, [onUpsertNote]);

  const handleDeleteCurrent = useCallback(() => {
    const current = modalDraftRef.current;
    if (current?.id) {
      onDeleteNote(current.id);
    }
    setModalDraft(null);
  }, [onDeleteNote]);

  const openBlankAreaModalAt = useCallback(
    (clientX: number, clientY: number, rawTarget: EventTarget | null) => {
      const targetEl = rawTarget instanceof Element ? rawTarget : null;
      if (!targetEl) return false;
      if (!targetEl.closest("main")) return false;
      if (targetEl.closest(INTERACTIVE_OR_UI_SELECTOR)) return false;

      // Only trigger on genuinely blank areas (never hijack word hits)
      const wordHit = extractWordAtPoint(clientX, clientY, rawTarget);
      if (wordHit !== null) return false;

      const { anchorEl, anchorId, anchorLabel } = resolveAnchorTarget(targetEl, activeView);
      const rect = anchorEl?.getBoundingClientRect();
      const rawRatio =
        rect && rect.height > 20 ? (clientY - rect.top) / rect.height : 0.2;
      const clamped = Math.max(0.05, Math.min(0.92, Number(rawRatio.toFixed(3))));

      setModalDraft({
        view: activeView,
        subContext,
        anchorId,
        anchorLabel,
        yRatio: clamped,
        normalizedSlot: normalizeBookmarkSlot(clamped),
        title: "",
        body: "",
      });
      return true;
    },
    [activeView, subContext]
  );

  // Desktop right-click + Mobile long-press blank area triggers
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      if (modalDraftRef.current || viewerNoteRef.current) return;
      const opened = openBlankAreaModalAt(e.clientX, e.clientY, e.target);
      if (opened) {
        e.preventDefault();
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (modalDraftRef.current || viewerNoteRef.current || e.touches.length !== 1) return;
      const target = e.target;
      if (!(target instanceof Element)) return;
      if (!target.closest("main")) return;
      if (target.closest(INTERACTIVE_OR_UI_SELECTOR)) return;

      const touch = e.touches[0];
      if (touchTimerRef.current) {
        window.clearTimeout(touchTimerRef.current);
      }
      touchStartRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        target,
      };

      touchTimerRef.current = window.setTimeout(() => {
        touchTimerRef.current = null;
        const start = touchStartRef.current;
        if (!start) return;
        const opened = openBlankAreaModalAt(start.x, start.y, start.target);
        if (opened) {
          suppressClickUntilRef.current = Date.now() + 500;
          try {
            navigator.vibrate?.(14);
          } catch {
            // Ignore unsupported vibration
          }
        }
      }, 420);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!touchTimerRef.current || !touchStartRef.current || e.touches.length !== 1) return;
      const touch = e.touches[0];
      if (Math.hypot(touch.clientX - touchStartRef.current.x, touch.clientY - touchStartRef.current.y) > 10) {
        window.clearTimeout(touchTimerRef.current);
        touchTimerRef.current = null;
        touchStartRef.current = null;
      }
    };

    const handleTouchEnd = () => {
      if (touchTimerRef.current) {
        window.clearTimeout(touchTimerRef.current);
        touchTimerRef.current = null;
      }
      touchStartRef.current = null;
    };

    const handleClickCapture = (e: MouseEvent) => {
      if (Date.now() < suppressClickUntilRef.current) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (modalDraftRef.current) {
          e.preventDefault();
          saveAndCloseModal();
        } else if (viewerNoteRef.current) {
          e.preventDefault();
          setViewerNote(null);
        }
      }
    };

    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("touchstart", handleTouchStart, { passive: true });
    document.addEventListener("touchmove", handleTouchMove, { passive: true });
    document.addEventListener("touchend", handleTouchEnd, { passive: true });
    document.addEventListener("touchcancel", handleTouchEnd, { passive: true });
    document.addEventListener("click", handleClickCapture, true);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("touchstart", handleTouchStart);
      document.removeEventListener("touchmove", handleTouchMove);
      document.removeEventListener("touchend", handleTouchEnd);
      document.removeEventListener("touchcancel", handleTouchEnd);
      document.removeEventListener("click", handleClickCapture, true);
      document.removeEventListener("keydown", handleKeyDown);
      if (touchTimerRef.current) window.clearTimeout(touchTimerRef.current);
    };
  }, [openBlankAreaModalAt, saveAndCloseModal]);

  // Compute uniform normalized section-margin bookmark pin positions fixed in document coordinates
  // so pins remain locked to their original section spot and scroll natively with the page.
  useEffect(() => {
    let rafId: number | null = null;

    const recomputePins = () => {
      rafId = null;
      if (visibleViewNotes.length === 0) {
        setPins([]);
        return;
      }

      const rootEl = document.getElementById("notes-pin-root");
      const rootRect = rootEl?.getBoundingClientRect();
      const rootLeft = rootRect?.left ?? 0;
      const rootTop = rootRect?.top ?? 0;
      const rootWidth = rootRect?.width || window.innerWidth;

      const isWideGutter = window.innerWidth >= 1480;
      const anchorEls = new Map<string, Element>();

      document.querySelectorAll("main [data-note-anchor]").forEach((el) => {
        const id = el.getAttribute("data-note-anchor");
        if (id) anchorEls.set(id, el);
      });
      const fallbackMain = document.querySelector("main");

      // Group notes by anchorId so collision stacking respects each section rail cleanly
      const grouped = new Map<string, StickyNoteRecord[]>();
      for (const note of visibleViewNotes) {
        const list = grouped.get(note.anchorId) ?? [];
        list.push(note);
        grouped.set(note.anchorId, list);
      }

      const nextPins: ComputedPin[] = [];

      for (const [anchorId, groupNotes] of grouped.entries()) {
        const anchorEl = anchorEls.get(anchorId) ?? fallbackMain;
        if (!anchorEl) continue;

        const rect = anchorEl.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) continue;

        // Convert viewport rect into invariant coordinates relative to #notes-pin-root
        const relTop = rect.top - rootTop;
        const relBottom = rect.bottom - rootTop;
        const relRight = rect.right - rootLeft;

        const sorted = [...groupNotes].sort(
          (a, b) => a.normalizedSlot - b.normalizedSlot || a.createdAt.localeCompare(b.createdAt)
        );

        const usableHeight = Math.max(48, rect.height - 52);
        const minTop = relTop + 8;
        const maxTop = Math.max(minTop, relBottom - 38);

        // Two-pass collision resolution strictly inside [minTop, maxTop] (no viewport clamping)
        const resolvedTops = sorted.map((note) =>
          Math.max(minTop, Math.min(relTop + 12 + (note.normalizedSlot / 8) * usableHeight, maxTop))
        );
        for (let i = 1; i < resolvedTops.length; i += 1) {
          resolvedTops[i] = Math.max(resolvedTops[i], resolvedTops[i - 1] + 36);
        }
        if (resolvedTops.length > 0 && resolvedTops[resolvedTops.length - 1] > maxTop) {
          resolvedTops[resolvedTops.length - 1] = maxTop;
          for (let i = resolvedTops.length - 2; i >= 0; i -= 1) {
            resolvedTops[i] = Math.min(resolvedTops[i], resolvedTops[i + 1] - 36);
          }
          for (let i = 0; i < resolvedTops.length; i += 1) {
            resolvedTops[i] = Math.max(minTop, resolvedTops[i]);
          }
        }

        // Wide desktop: uniform outer-right margin gutter tab; Narrow/mobile: inset card edge index pin
        const left = Math.max(
          8,
          isWideGutter
            ? Math.min(relRight + 10, rootWidth - 138)
            : Math.min(relRight - 22, rootWidth - 40)
        );

        sorted.forEach((note, idx) => {
          nextPins.push({
            note,
            top: Math.round(resolvedTops[idx]),
            left: Math.round(left),
            isWideGutter,
          });
        });
      }

      setPins(nextPins);
    };

    const scheduleRecompute = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(recomputePins);
    };

    recomputePins();

    const resizeObs = new ResizeObserver(scheduleRecompute);
    const mainEl = document.querySelector("main");
    if (mainEl) resizeObs.observe(mainEl);

    const mutObs = new MutationObserver(scheduleRecompute);
    if (mainEl) {
      mutObs.observe(mainEl, { childList: true, subtree: true });
    }

    window.addEventListener("resize", scheduleRecompute, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      mutObs.disconnect();
      window.removeEventListener("resize", scheduleRecompute);
    };
  }, [visibleViewNotes]);

  return (
    <>
      {/* Uniform Normalized Section-Margin Bookmark Pins */}
      {pins.map(({ note, top, left, isWideGutter }) => {
        const isHighlighted = highlightedNoteId === note.id;
        return (
          <button
            key={note.id}
            type="button"
            data-note-ui="true"
            onClick={() => setViewerNote(note)}
            title={`${note.anchorLabel}: ${note.title || note.body}`}
            aria-label={`Open note bookmark in ${note.anchorLabel}`}
            style={{
              position: "absolute",
              top: `${top}px`,
              left: `${left}px`,
            }}
            className={`z-30 transition-colors cursor-pointer group ${
              isWideGutter
                ? `w-[126px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border shadow-sm text-left ${
                    isHighlighted
                      ? "bg-[#EFF6FF] border-[#1D4ED8] ring-2 ring-[#1D4ED8]/30 text-[#0F172A]"
                      : "bg-white border-[#CBD5E1] hover:border-[#1D4ED8] text-[#0F172A]"
                  }`
                : `w-8 h-8 rounded-lg border shadow-sm flex items-center justify-center ${
                    isHighlighted
                      ? "bg-[#1D4ED8] border-[#1D4ED8] ring-2 ring-[#1D4ED8]/35 text-white"
                      : "bg-white border-[#CBD5E1] hover:border-[#1D4ED8] text-[#1D4ED8]"
                  }`
            }`}
          >
            <Bookmark
              className={`w-3.5 h-3.5 shrink-0 ${
                isWideGutter
                  ? "text-[#1D4ED8] fill-[#DBEAFE]"
                  : isHighlighted
                    ? "text-white fill-white/25"
                    : "text-[#1D4ED8] fill-[#DBEAFE]"
              }`}
              aria-hidden="true"
            />
            {isWideGutter && (
              <span className="font-notes text-[11px] font-medium truncate">
                {getPreviewSnippet(note)}
              </span>
            )}
          </button>
        );
      })}

      {/* Existing Note Reader: Warm Yellowish Off-White Note Paper (Near Full Screen on Mobile) */}
      {viewerNote && !modalDraft && (
        <div
          data-note-ui="true"
          className="fixed inset-0 z-50 bg-[#0F172A]/45 backdrop-blur-[1px] flex items-center justify-center p-2 sm:p-6"
          onClick={() => setViewerNote(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Study Note Paper"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full h-[90dvh] sm:h-auto sm:min-h-[420px] sm:max-h-[84vh] sm:max-w-xl bg-[#FDF9E4] border border-[#E6DEB8] rounded-xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col"
          >
            <button
              type="button"
              onClick={() => setViewerNote(null)}
              aria-label="Close note paper"
              className="absolute top-3 right-3 z-10 p-1.5 rounded-lg text-[#78716C] hover:text-[#1C1917] hover:bg-[#F3EBC5]/70 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Clean distraction-free paper text area */}
            <div className="flex-1 overflow-y-auto px-6 pt-7 pb-6 sm:px-8 sm:pt-8">
              {viewerNote.title.trim() && (
                <h2 className="font-notes text-lg font-semibold text-[#1C1917] pr-8 mb-3 break-words">
                  {viewerNote.title}
                </h2>
              )}
              <div
                className={`font-notes text-[16px] leading-[1.85] text-[#1C1917] whitespace-pre-wrap break-words ${
                  !viewerNote.title.trim() ? "pr-7" : ""
                }`}
              >
                {viewerNote.body.trim() || viewerNote.title.trim()}
              </div>
            </div>

            {/* Minimal bottom bar with small Edit icon button */}
            <div className="px-5 py-3 sm:px-7 border-t border-[#ECE3BC]/80 bg-[#FAF3D3]/60 flex items-center justify-end">
              <button
                type="button"
                onClick={() => {
                  const noteToEdit = viewerNote;
                  flushSync(() => {
                    setViewerNote(null);
                    setModalDraft({
                      id: noteToEdit.id,
                      view: noteToEdit.view,
                      subContext: noteToEdit.subContext,
                      anchorId: noteToEdit.anchorId,
                      anchorLabel: noteToEdit.anchorLabel,
                      yRatio: noteToEdit.yRatio,
                      normalizedSlot: noteToEdit.normalizedSlot,
                      title: noteToEdit.title,
                      body: noteToEdit.body,
                      createdAt: noteToEdit.createdAt,
                      updatedAt: noteToEdit.updatedAt,
                    });
                  });
                  const el = bodyTextareaRef.current;
                  if (el) {
                    el.focus();
                    const len = el.value.length;
                    el.setSelectionRange(len, len);
                  }
                }}
                aria-label="Edit note"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DED5AA] bg-[#FEFCE8] hover:bg-[#F5EECA] text-xs font-medium text-[#44403C] transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Edit</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unicode & Burmese Sticky Note Modal (Auto-Saves on Close) */}
      {modalDraft && (
        <div
          data-note-ui="true"
          className="fixed inset-0 z-50 bg-[#0F172A]/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={saveAndCloseModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Unicode & Burmese Study Note"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white border border-[#CBD5E1] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-start justify-between gap-4 bg-[#F8FAFC]">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#475569]">
                  <Bookmark className="w-3.5 h-3.5 text-[#1D4ED8] fill-[#DBEAFE]" aria-hidden="true" />
                  <span className="font-semibold text-[#1D4ED8]">{modalDraft.anchorLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    Slot {modalDraft.normalizedSlot + 1}/9
                  </span>
                </div>
                <h2 className="text-base font-semibold text-[#0F172A]">
                  {modalDraft.id ? "Edit Study Bookmark Note" : "New Unicode Study Note"}
                </h2>
              </div>

              <button
                type="button"
                onClick={saveAndCloseModal}
                aria-label="Save and close note"
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#E2E8F0]/60 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body Form */}
            <div className="p-5 space-y-4 overflow-y-auto">
              <div className="space-y-1.5">
                <label htmlFor="sticky-note-title" className="block text-xs font-medium text-[#475569]">
                  Note Title (Optional · Any language / မြန်မာစာ / Deutsch)
                </label>
                <input
                  id="sticky-note-title"
                  type="text"
                  value={modalDraft.title}
                  onChange={(e) =>
                    setModalDraft((prev) => (prev ? { ...prev, title: e.target.value } : prev))
                  }
                  placeholder="e.g. Akkusativ မှတ်စု · Café Ordering Rule"
                  spellCheck={false}
                  className="font-notes w-full bg-[#F8FAFC] border border-[#E2E8F0] focus:border-[#1D4ED8] rounded-lg px-3.5 py-2 text-sm text-[#0F172A]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="sticky-note-body" className="block text-xs font-medium text-[#475569]">
                  Unicode Note Content (Auto-saved when closed)
                </label>
                <textarea
                  ref={bodyTextareaRef}
                  id="sticky-note-body"
                  autoFocus
                  rows={6}
                  value={modalDraft.body}
                  onChange={(e) =>
                    setModalDraft((prev) => (prev ? { ...prev, body: e.target.value } : prev))
                  }
                  placeholder={"Write freely in Burmese (မြန်မာစာ), German, or English...\nဥပမာ — der Kaffee သည် Akkusativ တွင် einen Kaffee ဖြစ်သွားသည်။"}
                  spellCheck={false}
                  className="font-notes w-full bg-white border border-[#CBD5E1] focus:border-[#1D4ED8] rounded-xl px-4 py-3 text-[15px] text-[#0F172A] resize-y min-h-[168px]"
                />
              </div>
            </div>

            {/* Footer Controls */}
            <div className="px-5 py-3.5 border-t border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-3">
              <div>
                {modalDraft.id ? (
                  <button
                    type="button"
                    onClick={handleDeleteCurrent}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#FECACA] bg-white text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Delete Note</span>
                  </button>
                ) : (
                  <span className="text-[11px] text-[#64748B]">
                    Closes &amp; saves automatically
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={saveAndCloseModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-medium hover:bg-[#1E293B] transition-colors cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Save &amp; Close</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
