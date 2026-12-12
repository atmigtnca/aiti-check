import type { MatchRange } from './types';

export type MarkupKind = 'code' | 'table' | 'link' | 'html' | 'meta';

export interface MarkupRange extends MatchRange {
  kind: MarkupKind;
}

export interface MarkupScan {
  hidden: readonly MarkupRange[];
  hasMarkup: boolean;
}

const FENCE_OPEN = /^ {0,3}(`{3,}|~{3,})[^\n]*\n?/gm;
const INLINE_CODE_RUN = '`';
const HTML_COMMENT = /<!--[\s\S]*?-->/g;
const HTML_TAG = /<\/?[A-Za-z][^<>\n]{0,200}>/g;
const IMAGE = /!\[[^\]\n]*\]\([^)\n]*\)/g;
const LINK_TARGET = /\]\([^)\n]*\)/g;
const REFERENCE_TARGET = /\]\[[^\]\n]*\]/g;
const BARE_URL = /https?:\/\/[^\s<>()[\]"'`]+/g;
const REFERENCE_LINE = /^ {0,3}\[[^\]\n]+\]:[ \t]*\S[^\n]*$/gm;
const TABLE_ROW = /^ {0,3}\|.*$/gm;
const TABLE_DELIMITER = /^ {0,3}:?-{3,}:?(?:[ \t]*\|[ \t]*:?-{3,}:?)+[ \t]*$/gm;
const THEMATIC_BREAK = /^ {0,3}(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/gm;
const SETEXT_UNDERLINE = /^ {0,3}(?:=+|-{2,})[ \t]*$/gm;
const FRONT_MATTER = /^---\n[\s\S]*?\n---(?:\n|$)/gm;

const MARKERS = [
  /^ {0,3}#{1,6}[ \t]+/gm,
  /^[ \t]*(?:[-*+]|\d{1,9}[.)])[ \t]+/gm,
  /^[ \t]*(?:>[ \t]?)+/gm,
  /\*\*|__|~~|\*/g,
  /[[\]]/g,
];
const ESCAPES = /\\([\\`*_{}[\]()#+\-.!>~|])/g;

function rangesOf(text: string, pattern: RegExp, kind: MarkupKind): MarkupRange[] {
  const out: MarkupRange[] = [];
  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    out.push({ start, end: start + match[0].length, kind });
  }
  return out;
}

function fencedBlocks(text: string): MarkupRange[] {
  const out: MarkupRange[] = [];
  FENCE_OPEN.lastIndex = 0;
  let open = FENCE_OPEN.exec(text);
  while (open) {
    const fence = open[1];
    const bodyStart = open.index + open[0].length;
    const close = new RegExp('^ {0,3}' + fence[0] + '{' + fence.length + ',}[ \\t]*(?:\\n|$)', 'gm');
    close.lastIndex = bodyStart;
    const end = close.exec(text);
    const stop = end ? end.index + end[0].length : text.length;
    out.push({ start: open.index, end: stop, kind: 'code' });
    FENCE_OPEN.lastIndex = stop;
    open = FENCE_OPEN.exec(text);
  }
  return out;
}

function inlineCodeSpans(text: string): MarkupRange[] {
  const out: MarkupRange[] = [];
  let index = text.indexOf(INLINE_CODE_RUN);
  while (index !== -1) {
    let runEnd = index;
    while (text[runEnd] === INLINE_CODE_RUN) runEnd++;
    const fence = INLINE_CODE_RUN.repeat(runEnd - index);
    const close = text.indexOf(fence, runEnd);
    const paragraphBreak = text.indexOf('\n\n', runEnd);
    if (close === -1 || (paragraphBreak !== -1 && paragraphBreak < close)) {
      index = text.indexOf(INLINE_CODE_RUN, runEnd);
      continue;
    }
    out.push({ start: index, end: close + fence.length, kind: 'code' });
    index = text.indexOf(INLINE_CODE_RUN, close + fence.length);
  }
  return out;
}

function indentedBlocks(text: string): MarkupRange[] {
  const out: MarkupRange[] = [];
  let open: MarkupRange | undefined;
  let previousBlank = true;
  let offset = 0;
  for (const line of text.split('\n')) {
    const start = offset;
    const end = start + line.length;
    offset = end + 1;
    const indented = /^(?: {4,}|\t)/.test(line);
    if (line.trim() === '') {
      previousBlank = true;
      continue;
    }
    if (open) {
      if (indented) open.end = end;
      else open = undefined;
    } else if (previousBlank && indented && !/^[ \t]*(?:[-*+]\s|\d{1,9}[.)]\s|>|#{1,6}[ \t])/.test(line)) {
      open = { start, end, kind: 'code' };
      out.push(open);
    }
    previousBlank = false;
  }
  return out;
}

function mergeRanges(ranges: readonly MarkupRange[]): MarkupRange[] {
  const sorted = [...ranges].sort((a, b) => a.start - b.start || a.end - b.end);
  const merged: MarkupRange[] = [];
  for (const range of sorted) {
    const last = merged[merged.length - 1];
    if (last && range.start <= last.end) {
      if (range.end > last.end) merged[merged.length - 1] = { start: last.start, end: range.end, kind: last.kind };
    } else if (range.end > range.start) {
      merged.push({ ...range });
    }
  }
  return merged;
}

export function scanMarkup(text: string): MarkupScan {
  const hidden = mergeRanges([
    ...fencedBlocks(text),
    ...inlineCodeSpans(text),
    ...indentedBlocks(text),
    ...rangesOf(text, HTML_COMMENT, 'html'),
    ...rangesOf(text, HTML_TAG, 'html'),
    ...rangesOf(text, IMAGE, 'link'),
    ...rangesOf(text, LINK_TARGET, 'link'),
    ...rangesOf(text, REFERENCE_TARGET, 'link'),
    ...rangesOf(text, BARE_URL, 'link'),
    ...rangesOf(text, REFERENCE_LINE, 'link'),
    ...rangesOf(text, TABLE_ROW, 'table'),
    ...rangesOf(text, TABLE_DELIMITER, 'table'),
    ...rangesOf(text, THEMATIC_BREAK, 'meta'),
    ...rangesOf(text, SETEXT_UNDERLINE, 'meta'),
    ...rangesOf(text, FRONT_MATTER, 'meta'),
  ]);
  const markers = MARKERS.some((pattern) => new RegExp(pattern.source, pattern.flags).test(text));
  return { hidden, hasMarkup: markers || hidden.length > 0 };
}

export function stripMarkupMarkers(text: string): string {
  return MARKERS.reduce((acc, pattern) => acc.replace(pattern, ''), text).replace(ESCAPES, '$1');
}

export function intersectHidden(hidden: readonly MarkupRange[], start: number, end: number): boolean {
  let low = 0;
  let high = hidden.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (hidden[mid].start < end) low = mid + 1;
    else high = mid;
  }
  for (let i = low - 1; i >= 0 && hidden[i].end > start; i--) {
    if (hidden[i].start < end && hidden[i].end > start) return true;
  }
  return false;
}

export function visibleSlice(text: string, start: number, end: number, hidden: readonly MarkupRange[]): string {
  let visible = '';
  let cursor = start;
  for (const range of hidden) {
    if (range.end <= cursor) continue;
    if (range.start >= end) break;
    if (range.start > cursor) visible += text.slice(cursor, range.start);
    cursor = Math.max(cursor, range.end);
  }
  if (cursor < end) visible += text.slice(cursor, end);
  return stripMarkupMarkers(visible).replace(/\s+/g, ' ').trim();
}
