import { type MarkupRange, matchProjection, scanMarkup, visibleSlice } from './markdown';
import type { MatchRange, Span } from './types';

export interface AnalysisNode {
  readonly start: number;
  readonly end: number;
  children(): AnalysisNode[];
  spans(): Span[];
  count(): number;
  weight(): number;
}

abstract class CompositeNode implements AnalysisNode {
  constructor(
    readonly start: number,
    readonly end: number,
  ) {}
  abstract children(): AnalysisNode[];
  spans(): Span[] {
    return this.children().flatMap((c) => c.spans());
  }
  count(): number {
    return this.children().reduce((n, c) => n + c.count(), 0);
  }
  weight(): number {
    return this.children().reduce((n, c) => n + c.weight(), 0);
  }
}

export class SentenceNode implements AnalysisNode {
  private hits: Span[] = [];
  constructor(
    readonly index: number,
    readonly start: number,
    readonly end: number,
    readonly text: string,
    readonly visible: string,
  ) {}
  children(): AnalysisNode[] {
    return [];
  }
  add(span: Span): void {
    this.hits.push(span);
  }
  spans(): Span[] {
    return this.hits;
  }
  count(): number {
    return this.hits.length;
  }
  weight(): number {
    return this.hits.reduce((n, s) => n + s.weight, 0);
  }
}

export class ParagraphNode extends CompositeNode {
  constructor(
    start: number,
    end: number,
    readonly sentences: SentenceNode[],
  ) {
    super(start, end);
  }
  children(): AnalysisNode[] {
    return this.sentences;
  }
}

export class DocumentNode extends CompositeNode {
  private ordered?: SentenceNode[];
  private proseOrdered?: SentenceNode[];
  private proseText?: string;
  private proseChars?: number;
  constructor(
    readonly text: string,
    readonly paragraphs: ParagraphNode[],
    readonly hidden: readonly MarkupRange[],
    readonly hasMarkup: boolean,
    readonly matchText: string,
    private readonly matchOrigin: readonly number[] | undefined,
  ) {
    super(0, text.length);
  }
  originalRange(start: number, end: number): MatchRange {
    if (this.matchOrigin === undefined) return { start, end };
    const originStart = this.matchOrigin[start] ?? this.text.length;
    const originEnd = Math.max(originStart + 1, this.matchOrigin[end] ?? this.text.length);
    return { start: originStart, end: Math.min(originEnd, this.text.length) };
  }
  children(): AnalysisNode[] {
    return this.paragraphs;
  }
  sentences(): SentenceNode[] {
    this.ordered ??= this.paragraphs.flatMap((p) => p.sentences);
    return this.ordered;
  }
  proseSentences(): SentenceNode[] {
    this.proseOrdered ??= this.sentences().filter((sentence) => sentence.visible !== '');
    return this.proseOrdered;
  }
  prose(): string {
    this.proseText ??= this.proseSentences()
      .map((sentence) => sentence.visible)
      .join('\n');
    return this.proseText;
  }
  bodyChars(): number {
    if (this.proseChars === undefined) {
      this.proseChars = this.proseSentences().reduce((total, sentence) => total + countTextChars(sentence.visible), 0);
    }
    return this.proseChars;
  }
  sentenceAt(offset: number): SentenceNode | undefined {
    const list = this.sentences();
    let low = 0;
    let high = list.length - 1;
    while (low <= high) {
      const mid = (low + high) >> 1;
      const sentence = list[mid];
      if (offset < sentence.start) high = mid - 1;
      else if (offset >= sentence.end) low = mid + 1;
      else return sentence;
    }
    return undefined;
  }
}

const WHITESPACE = new Set([0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x20, 0xa0, 0x1680, 0x2028, 0x2029, 0x202f, 0x205f, 0x3000, 0xfeff]);

function countTextChars(text: string): number {
  let count = 0;
  for (let index = 0; index < text.length; index++) {
    const code = text.charCodeAt(index);
    if (!WHITESPACE.has(code) && !(code >= 0x2000 && code <= 0x200a)) count++;
  }
  return count;
}

const PARAGRAPH_BREAK = /\n[ ]*\n+/g;
const CLOSING_MARKS = '"\'\u201d\u2019)\\]\u300d\u300f\u3009\u300b\u3015\u3011\u00bb\u203a\uff5d\uff02';
const FOOTNOTE_REF = '\\[\\^[^\\]\\n]{1,60}\\]';
const ENTITY_TERMINAL = '(?:&#(?:46|33|63|8230);|&#[xX](?:2[eE]|21|3[fF]|2026);|&hellip;)';
const ENTITY_SPACE = '(?:&#32;|&#[xX]20;|&nbsp;)';
const SENTENCE_BREAK = new RegExp(`(?:[.?!\u2026]+|${ENTITY_TERMINAL})(?:[${CLOSING_MARKS}]|${FOOTNOTE_REF})*(?=(?:\\s|${ENTITY_SPACE})|$|<)|\\n|[\\u3002\\uff01\\uff1f\\uff61]+(?:[${CLOSING_MARKS}]|${FOOTNOTE_REF})*`, 'g');
const CJK_TERMINALS = /^[\u3002\uff01\uff1f\uff61]/;
const INITIALISM_TAIL = /[A-Za-z](?:\.\s?[A-Za-z])+\.$/;
const SINGLE_INITIAL_TAIL = /(?:^|\s)[A-Za-z]\.$/;
const DATE_DOT_CHAIN = /\d{4}\.\s?\d{1,2}\.\s?\d{1,2}\.$/;
const DIGIT_DOT_TAIL = /\d\.$/;
const HARD_LINE_BREAK = /(?: {2,}|\\)$/;
const NEXT_BLOCK_LINE = /^[ \t]{0,3}(?:#{1,6}[ \t]|>|\||`{3,}|~{3,}|[-*+][ \t]|\d{1,9}[.)][ \t]|\[[^\]\n]{1,60}\]:)/;
const CONTINUED_BLOCK_LINE = /^[ \t]{0,3}(?:#{1,6}[ \t]|>|\||`{3,}|~{3,}|\[[^\]\n]{1,60}\]:)/;
const RULE_LINE = /^[ \t]{0,3}(?:(?:-[ \t]*){3,}|(?:=[ \t]*){3,}|(?:\*[ \t]*){3,}|(?:_[ \t]*){3,})[ \t]*$/;
const LIST_MARKER_TAIL = /(?:^|\s)\d{1,3}\.$/;
const BRACKET_CLOSERS: Record<string, string> = {
  '(': ')',
  '[': ']',
  '\uff08': '\uff09',
  '\uff3b': '\uff3d',
  '\u300c': '\u300d',
  '\u300e': '\u300f',
  '\u3008': '\u3009',
  '\u300a': '\u300b',
  '\u3014': '\u3015',
  '\u3010': '\u3011',
};
const CLOSER_SET = new Set(Object.values(BRACKET_CLOSERS));

function lineAround(body: string, newline: number): { previous: string; next: string } {
  const previous = body.slice(body.lastIndexOf('\n', newline - 1) + 1, newline);
  const nextEnd = body.indexOf('\n', newline + 1);
  return { previous, next: body.slice(newline + 1, nextEnd === -1 ? body.length : nextEnd) };
}

function softWrapped(body: string, newline: number): boolean {
  const { previous, next } = lineAround(body, newline);
  if (HARD_LINE_BREAK.test(previous)) return false;
  if (CONTINUED_BLOCK_LINE.test(previous) || NEXT_BLOCK_LINE.test(next)) return false;
  if (RULE_LINE.test(previous) || RULE_LINE.test(next)) return false;
  return true;
}

function lastClosers(body: string): Map<string, number> {
  const found = new Map<string, number>();
  for (let index = body.length - 1; index >= 0; index--) {
    const ch = body[index];
    if (CLOSER_SET.has(ch) && !found.has(ch)) found.set(ch, index);
  }
  return found;
}

function keepsSentenceGoing(body: string, matched: string, matchStart: number, matchEnd: number, open: readonly string[], last: Map<string, number>): boolean {
  const head = matched[0];
  if (head === '\n' || CJK_TERMINALS.test(matched)) return false;
  if (head === '.') {
    const tail = body.slice(Math.max(0, matchStart - 40), matchStart + 1);
    if (INITIALISM_TAIL.test(tail) || LIST_MARKER_TAIL.test(tail)) return true;
    if (DATE_DOT_CHAIN.test(tail)) return true;
    let rest = matchEnd;
    while (rest < body.length && /\s/.test(body[rest])) rest++;
    const next = body[rest] ?? '';
    if (DIGIT_DOT_TAIL.test(tail) && /\d/.test(next)) return true;
    if (SINGLE_INITIAL_TAIL.test(tail) && /[A-Za-z]/.test(next) && body[rest + 1] === '.') return true;
  }
  const closer = open[open.length - 1];
  const closingAt = closer === undefined ? undefined : last.get(closer);
  return closingAt !== undefined && closingAt >= matchEnd;
}

function startsInsideHidden(hidden: readonly MarkupRange[], offset: number): boolean {
  let low = 0;
  let high = hidden.length - 1;
  let candidate: MarkupRange | undefined;
  while (low <= high) {
    const mid = (low + high) >> 1;
    const range = hidden[mid];
    if (range.start <= offset) {
      candidate = range;
      low = mid + 1;
    } else high = mid - 1;
  }
  return candidate !== undefined && offset < candidate.end;
}

function htmlTagStartsAt(hidden: readonly MarkupRange[], offset: number): boolean {
  let low = 0;
  let high = hidden.length - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    const range = hidden[mid];
    if (range.start === offset) return range.kind === 'html';
    if (range.start < offset) low = mid + 1;
    else high = mid - 1;
  }
  return false;
}

function trimRange(text: string, start: number, end: number): [number, number] {
  while (start < end && /\s/.test(text[start])) start++;
  while (end > start && /\s/.test(text[end - 1])) end--;
  return [start, end];
}

export function buildDocument(text: string): DocumentNode {
  const { hidden, hasMarkup } = scanMarkup(text);
  const paragraphs: ParagraphNode[] = [];
  let index = 1;
  let cursor = 0;
  const bounds: [number, number][] = [];
  for (const m of text.matchAll(PARAGRAPH_BREAK)) {
    bounds.push([cursor, m.index]);
    cursor = m.index + m[0].length;
  }
  bounds.push([cursor, text.length]);
  for (const [ps, pe] of bounds) {
    const [pStart, pEnd] = trimRange(text, ps, pe);
    if (pStart >= pEnd) continue;
    const body = text.slice(pStart, pEnd);
    const sentences: SentenceNode[] = [];
    const last = lastClosers(body);
    const open: string[] = [];
    let s = 0;
    let scanned = 0;
    const pushSentence = (from: number, to: number) => {
      const [a, b] = trimRange(text, pStart + from, pStart + to);
      if (a < b) {
        sentences.push(new SentenceNode(index++, a, b, text.slice(a, b).replace(/[ \t]*\n[ \t]*/g, ' '), visibleSlice(text, a, b, hidden)));
      }
    };
    for (const m of body.matchAll(SENTENCE_BREAK)) {
      const end = m.index + m[0].length;
      for (let at = scanned; at < end; at++) {
        const ch = body[at];
        const closer = BRACKET_CLOSERS[ch];
        if (closer !== undefined) open.push(closer);
        else if (open[open.length - 1] === ch) open.pop();
      }
      scanned = end;
      if (m[0][0] === '\n' && softWrapped(body, m.index)) continue;
      if (m[0][0] === '\n') open.length = 0;
      if (m[0][0] !== '\n' && startsInsideHidden(hidden, pStart + m.index)) continue;
      if (keepsSentenceGoing(body, m[0], m.index, end, open, last)) continue;
      if (m[0][0] !== '\n' && body[end] === '<' && !htmlTagStartsAt(hidden, pStart + end)) continue;
      pushSentence(s, end);
      s = end;
    }
    pushSentence(s, body.length);
    paragraphs.push(new ParagraphNode(pStart, pEnd, sentences));
  }
  const projection = matchProjection(text, hidden);
  return new DocumentNode(text, paragraphs, hidden, hasMarkup, projection.text, projection.origin);
}
