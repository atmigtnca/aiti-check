import { type MarkupRange, scanMarkup, visibleSlice } from './markdown';
import type { Span } from './types';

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
  ) {
    super(0, text.length);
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
const SENTENCE_BREAK = /[.?!…]+["'”’)\]]*(?=\s|$)|\n/g;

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
    let s = 0;
    const pushSentence = (from: number, to: number) => {
      const [a, b] = trimRange(text, pStart + from, pStart + to);
      if (a < b) sentences.push(new SentenceNode(index++, a, b, text.slice(a, b), visibleSlice(text, a, b, hidden)));
    };
    for (const m of body.matchAll(SENTENCE_BREAK)) {
      pushSentence(s, m.index + m[0].length);
      s = m.index + m[0].length;
    }
    pushSentence(s, body.length);
    paragraphs.push(new ParagraphNode(pStart, pEnd, sentences));
  }
  return new DocumentNode(text, paragraphs, hidden, hasMarkup);
}
