import { cleanWordToken } from "../data/wordDictionary";

const WORD_CHAR_RE = /[\p{L}\p{N}ßäöüÄÖÜ'-]/u;

export interface ExtractedWordHit {
  word: string;
  contextSentence: string;
  explicitLang: "de" | "en" | null;
  rect: { left: number; right: number; top: number; bottom: number };
  range: Range;
}

function getCaretNodeAndOffset(x: number, y: number): { node: Node; offset: number } | null {
  const doc = document as Document & {
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
  };

  if (typeof doc.caretRangeFromPoint === "function") {
    const r = doc.caretRangeFromPoint(x, y);
    if (r) return { node: r.startContainer, offset: r.startOffset };
  }
  if (typeof doc.caretPositionFromPoint === "function") {
    const pos = doc.caretPositionFromPoint(x, y);
    if (pos) return { node: pos.offsetNode, offset: pos.offset };
  }
  return null;
}

export function extractWordAtPoint(
  x: number,
  y: number,
  eventTarget: EventTarget | null
): ExtractedWordHit | null {
  const targetEl = eventTarget instanceof Element ? eventTarget : null;
  if (!targetEl) return null;

  if (
    targetEl.closest(
      "[data-word-inspector], [data-note-ui], [data-no-word-lookup], input, textarea, select, option, svg, img, video, audio"
    )
  ) {
    return null;
  }

  if (!targetEl.closest("header, main, footer")) {
    return null;
  }

  const caret = getCaretNodeAndOffset(x, y);
  if (!caret || caret.node.nodeType !== Node.TEXT_NODE) return null;

  const textNode = caret.node as Text;
  const text = textNode.textContent ?? "";
  if (!text.trim()) return null;

  let idx = caret.offset;
  if (idx >= text.length) idx = text.length - 1;
  if (idx < 0) return null;

  if (!WORD_CHAR_RE.test(text[idx] ?? "")) {
    if (idx > 0 && WORD_CHAR_RE.test(text[idx - 1] ?? "")) {
      idx = idx - 1;
    } else {
      return null;
    }
  }

  let start = idx;
  while (start > 0 && WORD_CHAR_RE.test(text[start - 1] ?? "")) {
    start -= 1;
  }

  let end = idx + 1;
  while (end < text.length && WORD_CHAR_RE.test(text[end] ?? "")) {
    end += 1;
  }

  const rawSlice = text.slice(start, end);
  const word = cleanWordToken(rawSlice);
  if (!word || word.length > 60 || !/[\p{L}\p{N}]/u.test(word)) {
    return null;
  }

  const leadTrim = rawSlice.indexOf(word);
  const rangeStart = leadTrim >= 0 ? start + leadTrim : start;
  const rangeEnd = Math.min(text.length, rangeStart + word.length);

  const wordRange = document.createRange();
  wordRange.setStart(textNode, rangeStart);
  wordRange.setEnd(textNode, rangeEnd);

  const rect = wordRange.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;

  // Reject whitespace hits where caretRangeFromPoint snapped across empty padding/margins
  const pad = 6;
  if (x < rect.left - pad || x > rect.right + pad || y < rect.top - pad || y > rect.bottom + pad) {
    return null;
  }

  const parentLangEl = textNode.parentElement?.closest("[data-lang]");
  const explicitAttr = parentLangEl?.getAttribute("data-lang");
  const explicitLang = explicitAttr === "de" ? "de" : explicitAttr === "en" ? "en" : null;

  const blockText = textNode.parentElement?.textContent ?? text;
  const contextSentence = blockText.trim().slice(0, 180);

  return {
    word,
    contextSentence,
    explicitLang,
    rect: {
      left: rect.left,
      right: rect.right,
      top: rect.top,
      bottom: rect.bottom,
    },
    range: wordRange,
  };
}
