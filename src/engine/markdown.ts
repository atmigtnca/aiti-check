import type { MatchRange } from './types';

export type MarkupKind = 'code' | 'table' | 'link' | 'html' | 'meta';

export interface MarkupRange extends MatchRange {
  kind: MarkupKind;
}

export interface MarkupScan {
  hidden: readonly MarkupRange[];
  hasMarkup: boolean;
}

const INLINE_CODE_RUN = '`';
const HTML_TAG_NAME_START = /[A-Za-z]/;
const HTML_TAG_LIMIT = 2000;
const CODE_ELEMENT_OPEN = /<(pre|code|script|style|template|textarea)\b[^<>]*>/gi;
const IMAGE = /!\[[^\]\n]*\]\([^)\n]*\)/g;
const LINK_TARGET_FALLBACK = /\]\([^)\n]*\)/g;
const REFERENCE_TARGET = /\]\[[^\]\n]*\]/g;
const BARE_URL = /https?:\/\/[^\s<>()[\]"'`]+/g;
const BARE_WWW = /www\.(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,}[^\s<>()[\]"'`\u1100-\u11FF\u3130-\u318F\uAC00-\uD7A3]*/gi;
const BARE_EMAIL = /(?:mailto:)?[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/gi;
const BARE_URL_PARTICLE = /[\uAC00-\uD7A3]{1,3}$/u;
const ASCII_WORD_END = /[A-Za-z0-9]$/;
const FOOTNOTE_REF = /\[\^[^\]\n]{1,60}\]/g;
const REFERENCE_LINE = /^ {0,3}\[[^\]\n]+\]:[ \t]*\S[^\n]*$/;
const REFERENCE_TITLE_LINE = /^[ \t]*(?:"[^"\n]*"|'[^'\n]*'|\([^)\n]*\))[ \t]*$/;
const TABLE_ROW = /^ {0,3}\|.*$/;
const TABLE_DELIMITER = /^ {0,3}:?-{3,}:?(?:[ \t]*\|[ \t]*:?-{3,}:?)+[ \t]*$/;
const TABLE_DELIMITER_CELL = /^:?-+:?$/;
const THEMATIC_BREAK = /^ {0,3}(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/;
const SETEXT_UNDERLINE = /^ {0,3}(?:=+|-{2,})[ \t]*$/;
const FRONT_MATTER = /^---\n[\s\S]*?\n---(?:\n|$)/gm;
const FENCE_HEAD = /^ {0,3}(`{3,}|~{3,})/;
const LIST_OR_HEADING = /^(?:[-*+]\s|\d{1,9}[.)]\s|#{1,6}[ \t])/;

const MARKERS = [
  /^[ \t]*(?:[-*+]|\d{1,9}[.)])[ \t]+\[[ xX]\](?=[ \t]|$)/gm,
  /^[ \t]*(?:>[ \t]?)+/gm,
  /^ {0,3}#{1,6}[ \t]+/gm,
  /^[ \t]*(?:[-*+]|\d{1,3}[.)])(?:[ \t]+|$)/gm,
  /==|\*\*|__|~~|\*/g,
  /[[\]]/g,
];
const ESCAPES = /\\([\\`*_{}[\]()#+\-.!>~|])/g;
const LINE_BREAK_TAG = /^<br[ \t]*\/?>$/i;
const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  middot: '\u00b7',
  hellip: '\u2026',
  mdash: '\u2014',
  ndash: '\u2013',
  lsquo: '\u2018',
  rsquo: '\u2019',
  ldquo: '\u201c',
  rdquo: '\u201d',
  shy: '',
  zwnj: '',
  zwj: '',
  lrm: '',
  rlm: '',
};
const INVISIBLE_ENTITY_CODES: ReadonlySet<number> = new Set([
  0x00ad, 0x200b, 0x200c, 0x200d, 0x200e, 0x200f, 0x202a, 0x202b, 0x202c, 0x202d, 0x202e, 0x2060, 0x2066, 0x2067, 0x2068,
  0x2069, 0xfeff,
]);
const ENTITY = /&(?:#(\d{1,7})|#[xX]([0-9a-fA-F]{1,6})|([a-zA-Z]{2,8}));/g;

interface SourceLine {
  readonly start: number;
  readonly end: number;
  readonly contentStart: number;
}

function quoteContentStart(line: string): number {
  let cursor = 0;
  for (;;) {
    let probe = cursor;
    let spaces = 0;
    while (spaces < 3 && line[probe] === ' ') {
      probe++;
      spaces++;
    }
    if (line[probe] !== '>') return cursor;
    probe++;
    if (line[probe] === ' ') probe++;
    cursor = probe;
  }
}

const LIST_ITEM_HEAD = /^( {0,3})([-*+]|\d{1,9}[.)])( +)\S/;

function columnOffset(content: string, columns: number): number {
  let reached = 0;
  let offset = 0;
  while (offset < content.length && reached < columns) {
    const char = content[offset];
    if (char === ' ') reached++;
    else if (char === '\t') reached += 4 - (reached % 4);
    else break;
    offset++;
  }
  return offset;
}

function sourceLines(text: string): SourceLine[] {
  const out: SourceLine[] = [];
  let start = 0;
  let itemColumns = 0;
  for (let index = 0; index <= text.length; index++) {
    if (index < text.length && text.charCodeAt(index) !== 10) continue;
    const end = index;
    const quoted = start + quoteContentStart(text.slice(start, end));
    const content = text.slice(quoted, end);
    const lead = indentation(content);
    const head = LIST_ITEM_HEAD.exec(content);
    if (content.trim() === '') {
      out.push({ start, end, contentStart: quoted });
    } else {
      if (head) itemColumns = head[1].length + head[2].length + (head[3].length > 4 ? 1 : head[3].length);
      else if (itemColumns === 0 || lead.columns < itemColumns) itemColumns = 0;
      const offset = itemColumns;
      const contentStart = Math.min(quoted + columnOffset(content, offset), end);
      out.push({ start, end, contentStart });
    }
    start = index + 1;
  }
  return out;
}

function indentation(content: string): { columns: number; offset: number } {
  let columns = 0;
  let offset = 0;
  while (offset < content.length) {
    const char = content[offset];
    if (char === ' ') {
      columns++;
      offset++;
    } else if (char === '\t') {
      columns += 4 - (columns % 4);
      offset++;
    } else break;
  }
  return { columns, offset };
}

function htmlTagEnd(text: string, start: number): number {
  let cursor = start + 1;
  if (text[cursor] === '/') cursor++;
  if (!HTML_TAG_NAME_START.test(text[cursor] ?? '')) return -1;
  let quote = '';
  while (cursor < text.length && cursor - start <= HTML_TAG_LIMIT) {
    const char = text[cursor];
    if (quote !== '') {
      if (char === quote) quote = '';
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === '>') {
      return cursor + 1;
    } else if (char === '<' || (char === '\n' && text[cursor + 1] === '\n')) {
      return -1;
    }
    cursor++;
  }
  return -1;
}

function htmlTagRanges(text: string): MarkupRange[] {
  const out: MarkupRange[] = [];
  let index = text.indexOf('<');
  while (index !== -1) {
    const end = htmlTagEnd(text, index);
    if (end === -1) {
      index = text.indexOf('<', index + 1);
      continue;
    }
    out.push({ start: index, end, kind: 'html' });
    index = text.indexOf('<', end);
  }
  return out;
}

function codeElementRanges(text: string): MarkupRange[] {
  const out: MarkupRange[] = [];
  let cursor = 0;
  for (const match of text.matchAll(CODE_ELEMENT_OPEN)) {
    const start = match.index ?? 0;
    if (start < cursor) continue;
    const tagEnd = start + match[0].length;
    const close = new RegExp(`</${match[1]}\\s*>`, 'i').exec(text.slice(tagEnd));
    const end = close === null ? text.length : tagEnd + close.index + close[0].length;
    out.push({ start, end, kind: 'code' });
    cursor = end;
  }
  return out;
}

function linkTargetRanges(text: string): MarkupRange[] {
  const out: MarkupRange[] = [];
  let cursor = 0;
  for (;;) {
    const start = text.indexOf('](', cursor);
    if (start === -1) return out;
    let pos = start + 2;
    while (text[pos] === ' ' || text[pos] === '\t') pos++;
    if (text[pos] === '<') {
      const angleEnd = text.indexOf('>', pos + 1);
      const newlineAt = text.indexOf('\n', pos + 1);
      if (angleEnd === -1 || (newlineAt !== -1 && newlineAt < angleEnd)) {
        cursor = start + 2;
        continue;
      }
      pos = angleEnd + 1;
    } else {
      let depth = 0;
      while (pos < text.length) {
        const char = text[pos];
        if (char === '\\' && pos + 1 < text.length) {
          pos += 2;
          continue;
        }
        if (char === '(') depth++;
        else if (char === ')') {
          if (depth === 0) break;
          depth--;
        } else if (/\s/.test(char)) break;
        pos++;
      }
    }
    let probe = pos;
    while (text[probe] === ' ' || text[probe] === '\t') probe++;
    const titleOpen = text[probe];
    if (titleOpen === '"' || titleOpen === "'") {
      const titleEnd = text.indexOf(titleOpen, probe + 1);
      const newlineAt = text.indexOf('\n', probe + 1);
      if (titleEnd !== -1 && (newlineAt === -1 || newlineAt > titleEnd)) {
        pos = titleEnd + 1;
        while (text[pos] === ' ' || text[pos] === '\t') pos++;
      }
    } else if (titleOpen === '(') {
      const titleEnd = text.indexOf(')', probe + 1);
      const newlineAt = text.indexOf('\n', probe + 1);
      if (titleEnd !== -1 && (newlineAt === -1 || newlineAt > titleEnd)) {
        pos = titleEnd + 1;
        while (text[pos] === ' ' || text[pos] === '\t') pos++;
      }
    }
    if (text[pos] === ')') {
      out.push({ start, end: pos + 1, kind: 'link' });
      cursor = pos + 1;
    } else {
      LINK_TARGET_FALLBACK.lastIndex = start;
      const fallback = LINK_TARGET_FALLBACK.exec(text);
      if (fallback !== null && fallback.index === start) {
        out.push({ start, end: start + fallback[0].length, kind: 'link' });
        cursor = start + fallback[0].length;
      } else {
        cursor = start + 2;
      }
    }
  }
}

const BARE_URL_TRAILING = /[.,:;!?]+$/;

function bareAddressEnd(address: string): number {
  const trimmed = address.replace(BARE_URL_TRAILING, '');
  const particle = BARE_URL_PARTICLE.exec(trimmed);
  if (particle === null) return trimmed.length;
  const before = trimmed.slice(0, trimmed.length - particle[0].length);
  return ASCII_WORD_END.test(before) ? before.length : trimmed.length;
}

function bareUrlRanges(text: string): MarkupRange[] {
  const out: MarkupRange[] = [];
  for (const match of text.matchAll(BARE_URL)) {
    const start = match.index ?? 0;
    if (match[0].replace(BARE_URL_TRAILING, '').endsWith('://')) continue;
    out.push({ start, end: start + bareAddressEnd(match[0]), kind: 'link' });
  }
  for (const match of text.matchAll(BARE_EMAIL)) {
    const start = match.index ?? 0;
    if (start > 0 && /[A-Za-z0-9._%+\-@:]/.test(text[start - 1])) continue;
    out.push({ start, end: start + bareAddressEnd(match[0]), kind: 'link' });
  }
  for (const match of text.matchAll(BARE_WWW)) {
    const start = match.index ?? 0;
    if (start > 0 && /[A-Za-z0-9.\-]/.test(text[start - 1])) continue;
    const trimmed = match[0].replace(BARE_URL_TRAILING, '');
    out.push({ start, end: start + trimmed.length, kind: 'link' });
  }
  return out;
}

function rangesOf(text: string, pattern: RegExp, kind: MarkupKind): MarkupRange[] {
  const out: MarkupRange[] = [];
  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    out.push({ start, end: start + match[0].length, kind });
  }
  return out;
}

function entityCharacter(decimal?: string, hex?: string, name?: string): string | undefined {
  if (name !== undefined) return NAMED_ENTITIES[name];
  const code = decimal !== undefined ? Number.parseInt(decimal, 10) : Number.parseInt(hex ?? '', 16);
  if (!Number.isInteger(code) || code <= 0 || code > 0x10ffff) return undefined;
  return INVISIBLE_ENTITY_CODES.has(code) ? '' : String.fromCodePoint(code);
}

function decodeEntities(text: string): string {
  return text.replace(ENTITY, (whole: string, decimal?: string, hex?: string, name?: string) => entityCharacter(decimal, hex, name) ?? whole);
}

function htmlCommentRanges(text: string): MarkupRange[] {
  const out: MarkupRange[] = [];
  let cursor = 0;
  for (;;) {
    const start = text.indexOf('<!--', cursor);
    if (start === -1) return out;
    const close = text.indexOf('-->', start + 2);
    if (close === -1) {
      out.push({ start, end: text.length, kind: 'html' });
      return out;
    }
    out.push({ start, end: close + 3, kind: 'html' });
    cursor = close + 3;
  }
}

export interface MatchProjection {
  readonly text: string;
  readonly origin: readonly number[] | undefined;
}

export function matchProjection(text: string, hidden: readonly MarkupRange[]): MatchProjection {
  let decoded = '';
  const origin: number[] = [];
  let cursor = 0;
  let changed = false;
  const appendFrom = (from: number, to: number) => {
    decoded += text.slice(from, to);
    for (let index = from; index < to; index++) origin.push(index);
  };
  for (const match of text.matchAll(ENTITY)) {
    const start = match.index;
    const character = entityCharacter(match[1], match[2], match[3]);
    if (character === undefined || intersectHidden(hidden, start, start + 1)) continue;
    appendFrom(cursor, start);
    for (let index = 0; index < character.length; index++) origin.push(start);
    decoded += character;
    cursor = start + match[0].length;
    changed = true;
  }
  if (!changed) return { text, origin: undefined };
  appendFrom(cursor, text.length);
  origin.push(text.length);
  return { text: decoded, origin };
}

function splitTableRow(content: string): string[] {
  const cells: string[] = [];
  let cell = '';
  for (let index = 0; index < content.length; index++) {
    const char = content[index];
    if (char === '\\' && content[index + 1] === '|') {
      cell += '|';
      index++;
      continue;
    }
    if (char === '|') {
      cells.push(cell);
      cell = '';
      continue;
    }
    cell += char;
  }
  cells.push(cell);
  const trimmed = content.trim();
  if (trimmed.startsWith('|') && cells[0]?.trim() === '') cells.shift();
  if (trimmed.endsWith('|') && !trimmed.endsWith('\\|') && cells[cells.length - 1]?.trim() === '') cells.pop();
  return cells;
}

function hasUnescapedPipe(content: string): boolean {
  for (let index = 0; index < content.length; index++) {
    if (content[index] === '\\' && content[index + 1] === '|') index++;
    else if (content[index] === '|') return true;
  }
  return false;
}

function isTableDelimiter(content: string, headerCellCount: number): boolean {
  if (headerCellCount < 2 && !hasUnescapedPipe(content)) return false;
  const cells = splitTableRow(content);
  return cells.length === headerCellCount && cells.every((cell) => TABLE_DELIMITER_CELL.test(cell.trim()));
}

function tableRanges(text: string, lines: readonly SourceLine[]): MarkupRange[] {
  const out: MarkupRange[] = [];
  let index = 0;
  while (index + 1 < lines.length) {
    const header = lines[index];
    const headerContent = text.slice(header.contentStart, header.end);
    const delimiter = lines[index + 1];
    const delimiterContent = text.slice(delimiter.contentStart, delimiter.end);
    const headerCells = splitTableRow(headerContent);
    const headerIsDelimiter = headerCells.length > 0 && headerCells.every((cell) => TABLE_DELIMITER_CELL.test(cell.trim()));
    if (headerContent.trim() === '' || headerIsDelimiter || !isTableDelimiter(delimiterContent, headerCells.length)) {
      index++;
      continue;
    }
    out.push({ start: header.contentStart, end: header.end, kind: 'table' });
    out.push({ start: delimiter.contentStart, end: delimiter.end, kind: 'table' });
    index += 2;
    while (index < lines.length) {
      const row = lines[index];
      const rowContent = text.slice(row.contentStart, row.end);
      if (rowContent.trim() === '' || !hasUnescapedPipe(rowContent)) break;
      out.push({ start: row.contentStart, end: row.end, kind: 'table' });
      index++;
    }
  }
  return out;
}

function referenceTitleRanges(text: string, lines: readonly SourceLine[]): MarkupRange[] {
  const out: MarkupRange[] = [];
  for (let index = 0; index + 1 < lines.length; index++) {
    const content = text.slice(lines[index].contentStart, lines[index].end);
    if (!REFERENCE_LINE.test(content)) continue;
    const next = lines[index + 1];
    const title = text.slice(next.contentStart, next.end);
    if (REFERENCE_TITLE_LINE.test(title)) out.push({ start: next.contentStart, end: next.end, kind: 'link' });
  }
  return out;
}

function lineRanges(text: string, lines: readonly SourceLine[], pattern: RegExp, kind: MarkupKind): MarkupRange[] {
  const out: MarkupRange[] = [];
  for (const line of lines) {
    const content = text.slice(line.contentStart, line.end);
    const match = pattern.exec(content);
    if (match && match.index === 0) out.push({ start: line.contentStart, end: line.contentStart + match[0].length, kind });
  }
  return out;
}

function fencedBlocks(text: string, lines: readonly SourceLine[]): MarkupRange[] {
  const out: MarkupRange[] = [];
  let open: { start: number; close: RegExp } | undefined;
  for (const line of lines) {
    const content = text.slice(line.contentStart, line.end);
    if (open) {
      if (open.close.test(content)) {
        out.push({ start: open.start, end: line.end, kind: 'code' });
        open = undefined;
      }
      continue;
    }
    const head = FENCE_HEAD.exec(content);
    if (!head) continue;
    const fence = head[1][0];
    open = { start: line.start, close: new RegExp('^ {0,3}' + fence + '{' + head[1].length + ',}[ \\t]*$') };
  }
  if (open) out.push({ start: open.start, end: text.length, kind: 'code' });
  return out;
}

const MATH_ENVIRONMENTS: Record<string, true> = {
  equation: true,
  'equation*': true,
  align: true,
  'align*': true,
  gather: true,
  'gather*': true,
  multline: true,
  'multline*': true,
  displaymath: true,
  math: true,
};
const PARAGRAPH_GAP = /\n[ \t]*\n/;

interface MathOpener {
  readonly start: number;
  readonly openerEnd: number;
  readonly closer: string;
}

function mathEnvironmentOpener(text: string, cursor: number): MathOpener | undefined {
  let at = text.indexOf('\\begin{', cursor);
  while (at !== -1) {
    const nameEnd = text.indexOf('}', at + 7);
    if (nameEnd === -1) return undefined;
    const name = text.slice(at + 7, nameEnd);
    if (MATH_ENVIRONMENTS[name] === true) return { start: at, openerEnd: nameEnd + 1, closer: '\\end{' + name + '}' };
    at = text.indexOf('\\begin{', nameEnd + 1);
  }
  return undefined;
}

function unescapedDoubleDollar(text: string, cursor: number): number {
  let at = text.indexOf('$$', cursor);
  while (at !== -1 && text[at - 1] === '\\') at = text.indexOf('$$', at + 2);
  return at;
}

function mathRanges(text: string): MarkupRange[] {
  const out: MarkupRange[] = [];
  let cursor = 0;
  while (cursor < text.length) {
    const openers: MathOpener[] = [];
    const dollar = unescapedDoubleDollar(text, cursor);
    if (dollar !== -1) openers.push({ start: dollar, openerEnd: dollar + 2, closer: '$$' });
    const paren = text.indexOf('\\(', cursor);
    if (paren !== -1) openers.push({ start: paren, openerEnd: paren + 2, closer: '\\)' });
    const bracket = text.indexOf('\\[', cursor);
    if (bracket !== -1) openers.push({ start: bracket, openerEnd: bracket + 2, closer: '\\]' });
    const environment = mathEnvironmentOpener(text, cursor);
    if (environment !== undefined) openers.push(environment);
    if (openers.length === 0) return out;
    openers.sort((left, right) => left.start - right.start);
    const opener = openers[0];
    const close = text.indexOf(opener.closer, opener.openerEnd);
    if (close === -1 || PARAGRAPH_GAP.test(text.slice(opener.openerEnd, close))) {
      cursor = opener.openerEnd;
      continue;
    }
    out.push({ start: opener.start, end: close + opener.closer.length, kind: 'code' });
    cursor = close + opener.closer.length;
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

function indentedBlocks(text: string, lines: readonly SourceLine[]): MarkupRange[] {
  const out: MarkupRange[] = [];
  let open: MarkupRange | undefined;
  let previousBlank = true;
  for (const line of lines) {
    const content = text.slice(line.contentStart, line.end);
    if (content.trim() === '') {
      previousBlank = true;
      continue;
    }
    const lead = indentation(content);
    const code = lead.columns >= 4 && !LIST_OR_HEADING.test(content.slice(lead.offset));
    if (open) {
      if (lead.columns >= 4) open.end = line.end;
      else open = undefined;
    } else if (previousBlank && code) {
      open = { start: line.start, end: line.end, kind: 'code' };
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
  const lines = sourceLines(text);
  const hidden = mergeRanges([
    ...fencedBlocks(text, lines),
    ...inlineCodeSpans(text),
    ...indentedBlocks(text, lines),
    ...htmlCommentRanges(text),
    ...htmlTagRanges(text),
    ...codeElementRanges(text),
    ...rangesOf(text, IMAGE, 'link'),
    ...linkTargetRanges(text),
    ...rangesOf(text, REFERENCE_TARGET, 'link'),
    ...rangesOf(text, FOOTNOTE_REF, 'link'),
    ...bareUrlRanges(text),
    ...mathRanges(text),
    ...lineRanges(text, lines, REFERENCE_LINE, 'link'),
    ...referenceTitleRanges(text, lines),
    ...lineRanges(text, lines, TABLE_ROW, 'table'),
    ...lineRanges(text, lines, TABLE_DELIMITER, 'table'),
    ...tableRanges(text, lines),
    ...lineRanges(text, lines, THEMATIC_BREAK, 'meta'),
    ...lineRanges(text, lines, SETEXT_UNDERLINE, 'meta'),
    ...rangesOf(text, FRONT_MATTER, 'meta'),
  ]);
  const markers = MARKERS.some((pattern) => new RegExp(pattern.source, pattern.flags).test(text));
  return { hidden, hasMarkup: markers || hidden.length > 0 };
}

const ATX_CLOSING = /^([ \t]{0,3}#{1,6}[ \t]+.*?)[ \t]+#+[ \t]*$/gm;

export function stripMarkupMarkers(text: string): string {
  return MARKERS.reduce((acc, pattern) => acc.replace(pattern, ''), text.replace(ATX_CLOSING, '$1')).replace(ESCAPES, '$1');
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
    if (LINE_BREAK_TAG.test(text.slice(range.start, range.end))) visible += ' ';
    cursor = Math.max(cursor, range.end);
  }
  if (cursor < end) visible += text.slice(cursor, end);
  return decodeEntities(stripMarkupMarkers(visible)).replace(/\s+/g, ' ').trim();
}
