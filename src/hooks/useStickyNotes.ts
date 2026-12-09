import { useCallback, useEffect, useState } from "react";
import type { StickyNoteRecord, StudioView } from "../types/curriculum";

const NOTES_STORAGE_KEY = "sprachwerk_unicode_notes_v1";

const VALID_VIEWS: ReadonlySet<StudioView> = new Set([
  "curriculum",
  "grammar",
  "alphabet",
  "pronunciation",
  "vocabulary",
  "exam",
]);

function clampYRatio(value: number): number {
  if (!Number.isFinite(value)) return 0.2;
  return Math.max(0.05, Math.min(0.92, Number(value.toFixed(3))));
}

export function normalizeBookmarkSlot(yRatio: number): number {
  const clamped = clampYRatio(yRatio);
  return Math.max(0, Math.min(8, Math.round(clamped * 8)));
}

function sanitizeNoteRecord(raw: unknown): StickyNoteRecord | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Partial<StickyNoteRecord>;
  if (typeof candidate.id !== "string" || !candidate.id.trim()) return null;
  if (typeof candidate.view !== "string" || !VALID_VIEWS.has(candidate.view as StudioView)) {
    return null;
  }
  const title = typeof candidate.title === "string" ? candidate.title : "";
  const body = typeof candidate.body === "string" ? candidate.body : "";
  if (!title.trim() && !body.trim()) return null;

  const yRatio = clampYRatio(typeof candidate.yRatio === "number" ? candidate.yRatio : 0.25);
  const normalizedSlot = normalizeBookmarkSlot(yRatio);
  const now = new Date().toISOString();

  return {
    id: candidate.id,
    view: candidate.view as StudioView,
    subContext: typeof candidate.subContext === "string" ? candidate.subContext : undefined,
    anchorId:
      typeof candidate.anchorId === "string" && candidate.anchorId.trim()
        ? candidate.anchorId.trim()
        : `view-${candidate.view}`,
    anchorLabel:
      typeof candidate.anchorLabel === "string" && candidate.anchorLabel.trim()
        ? candidate.anchorLabel.trim()
        : "Study Section",
    yRatio,
    normalizedSlot,
    title: title.trim(),
    body: body.trimEnd(),
    createdAt: typeof candidate.createdAt === "string" ? candidate.createdAt : now,
    updatedAt: typeof candidate.updatedAt === "string" ? candidate.updatedAt : now,
  };
}

function loadNotes(): StickyNoteRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(sanitizeNoteRecord)
      .filter((item): item is StickyNoteRecord => item !== null);
  } catch {
    return [];
  }
}

export interface UpsertNoteInput {
  id?: string;
  view: StudioView;
  subContext?: string;
  anchorId: string;
  anchorLabel: string;
  yRatio: number;
  title: string;
  body: string;
}

export function useStickyNotes() {
  const [notes, setNotes] = useState<StickyNoteRecord[]>(loadNotes);

  useEffect(() => {
    try {
      window.localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
    } catch {
      // Ignore storage quota issues
    }
  }, [notes]);

  const upsertNote = useCallback((input: UpsertNoteInput): StickyNoteRecord | null => {
    const trimmedTitle = input.title.trim();
    const trimmedBody = input.body.trim();

    if (!trimmedTitle && !trimmedBody) {
      if (input.id) {
        setNotes((prev) => prev.filter((n) => n.id !== input.id));
      }
      return null;
    }

    const now = new Date().toISOString();
    const yRatio = clampYRatio(input.yRatio);
    const normalizedSlot = normalizeBookmarkSlot(yRatio);

    let savedRecord: StickyNoteRecord | null = null;

    setNotes((prev) => {
      const existing = input.id ? prev.find((n) => n.id === input.id) : undefined;
      if (existing) {
        const updated: StickyNoteRecord = {
          ...existing,
          title: trimmedTitle,
          body: input.body.trimEnd(),
          updatedAt: now,
        };
        savedRecord = updated;
        return prev.map((n) => (n.id === existing.id ? updated : n));
      }

      const id =
        input.id ??
        (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `note-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

      const created: StickyNoteRecord = {
        id,
        view: input.view,
        subContext: input.subContext,
        anchorId: input.anchorId,
        anchorLabel: input.anchorLabel,
        yRatio,
        normalizedSlot,
        title: trimmedTitle,
        body: input.body.trimEnd(),
        createdAt: now,
        updatedAt: now,
      };
      savedRecord = created;
      return [created, ...prev];
    });

    return savedRecord;
  }, []);

  const deleteNote = useCallback((noteId: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
  }, []);

  const exportNotesJson = useCallback(() => {
    return JSON.stringify(
      {
        version: 1,
        exportedAt: new Date().toISOString(),
        notes,
      },
      null,
      2
    );
  }, [notes]);

  const importNotesJson = useCallback((rawJson: string): { ok: boolean; count: number } => {
    try {
      const parsed = JSON.parse(rawJson) as { notes?: unknown } | unknown[];
      const rawArray = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === "object" && Array.isArray(parsed.notes)
          ? parsed.notes
          : null;

      if (!rawArray) return { ok: false, count: 0 };

      const validated = rawArray
        .map(sanitizeNoteRecord)
        .filter((n): n is StickyNoteRecord => n !== null);

      setNotes((prev) => {
        const byId = new Map<string, StickyNoteRecord>();
        for (const item of prev) byId.set(item.id, item);
        for (const item of validated) byId.set(item.id, item);
        return Array.from(byId.values()).sort((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt)
        );
      });

      return { ok: true, count: validated.length };
    } catch {
      return { ok: false, count: 0 };
    }
  }, []);

  return {
    notes,
    upsertNote,
    deleteNote,
    exportNotesJson,
    importNotesJson,
  };
}
