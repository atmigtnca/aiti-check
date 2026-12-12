import type { Span } from './types';

/** Composite: 문서·문단·문장이 같은 인터페이스로 건수·가중치·하위 순회를 제공한다. */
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
  constructor(
    readonly text: string,
    readonly paragraphs: ParagraphNode[],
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
  /** 문장은 시작 위치순이므로 이분 탐색한다. 호출마다 전체 문장을 훑지 않는다. */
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

const PARAGRAPH_BREAK = /\n[ ]*\n+/g;
// 마침표·물음표·느낌표(연속 포함, 닫는 따옴표·괄호 포함) 뒤 공백, 또는 줄바꿈
const SENTENCE_END = /[.?!…]+["'”’)\]]*(?=\s|$)|\n/g;

function trimRange(text: string, start: number, end: number): [number, number] {
  while (start < end && /\s/.test(text[start])) start++;
  while (end > start && /\s/.test(text[end - 1])) end--;
  return [start, end];
}

/** 위생 처리된 글을 문서 → 문단(빈 줄) → 문장으로 나눈다. 문장 번호는 1부터. */
export function buildDocument(text: string): DocumentNode {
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
      if (a < b) sentences.push(new SentenceNode(index++, a, b, text.slice(a, b)));
    };
    for (const m of body.matchAll(SENTENCE_END)) {
      pushSentence(s, m.index + m[0].length);
      s = m.index + m[0].length;
    }
    pushSentence(s, body.length);
    paragraphs.push(new ParagraphNode(pStart, pEnd, sentences));
  }
  return new DocumentNode(text, paragraphs);
}
