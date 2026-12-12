import type { AnalysisResult } from '../engine/pipeline';
import type { Genre, Span } from '../engine/types';

export type Target = 'ChatGPT' | 'Claude' | 'Gemini' | '기타';
export type Intensity = '가볍게' | '보통';
export const TARGETS: Target[] = ['ChatGPT', 'Claude', 'Gemini', '기타'];
export const INTENSITIES: Intensity[] = ['가볍게', '보통'];

export interface FixItem {
  sentence: number;
  expression: string;
  ruleName: string;
  prescription: string;
}

export const DEFAULT_PRESERVE_RULES = [
  '사실·숫자·날짜·고유명사·따옴표 안 인용은 그대로 둔다.',
  '"~할 수 있다"를 단정으로 바꾸지 않는다.',
  '아래 목록에 표시한 곳만 고친다.',
  '전체 변경은 30% 이하로 한다.',
];

/** 조립이 끝난 프롬프트의 내용. 글자로 만드는 일은 PromptExport가 한다. */
export interface RewritePrompt {
  target: Target;
  intensity: Intensity;
  genre: Genre;
  preserveRules: string[];
  items: FixItem[];
  original: string;
}

export class MissingStepError extends Error {
  constructor(readonly missing: string[]) {
    super(`프롬프트 필수 단계가 빠졌습니다: ${missing.join(', ')}`);
  }
}

/** Builder: 대상·강도·장르·보존 규칙·항목·원문을 단계별로 받고 build()에서 빠진 단계를 검사한다. */
export class PromptBuilder {
  private target?: Target;
  private intensity?: Intensity;
  private genre?: Genre;
  private preserveRules?: string[];
  private items?: FixItem[];
  private original?: string;

  forTarget(target: Target): this {
    this.target = target;
    return this;
  }
  withIntensity(intensity: Intensity): this {
    this.intensity = intensity;
    return this;
  }
  inGenre(genre: Genre): this {
    this.genre = genre;
    return this;
  }
  preserving(rules: string[] = DEFAULT_PRESERVE_RULES): this {
    this.preserveRules = rules;
    return this;
  }
  withItems(items: FixItem[]): this {
    this.items = items;
    return this;
  }
  withOriginal(text: string): this {
    this.original = text;
    return this;
  }

  build(): RewritePrompt {
    const missing = [
      ['대상', this.target],
      ['강도', this.intensity],
      ['장르', this.genre],
      ['보존 규칙', this.preserveRules],
      ['고칠 곳', this.items],
      ['원문', this.original?.trim() ? this.original : undefined],
    ]
      .filter(([, v]) => v === undefined)
      .map(([k]) => k as string);
    if (missing.length) throw new MissingStepError(missing);
    return {
      target: this.target!,
      intensity: this.intensity!,
      genre: this.genre!,
      preserveRules: this.preserveRules!,
      items: this.items!,
      original: this.original!,
    };
  }
}

/** 분석 결과의 걸린 구간을 프롬프트 항목으로 바꾼다. 같은 문장·같은 규칙은 한 줄로 합친다. */
export function fixItemsFrom(result: AnalysisResult, ignored: ReadonlySet<string> = new Set()): FixItem[] {
  const items = new Map<string, FixItem>();
  for (const sentence of result.doc.sentences()) {
    for (const span of sentence.spans()) {
      if (ignored.has(spanKey(span))) continue;
      const key = `${sentence.index}:${span.ruleId}`;
      const prev = items.get(key);
      if (prev) {
        if (!prev.expression.split(' / ').includes(span.text)) prev.expression += ` / ${span.text}`;
      } else {
        items.set(key, { sentence: sentence.index, expression: span.text, ruleName: `${span.ruleId} ${span.name}`, prescription: span.prescription });
      }
    }
  }
  return [...items.values()];
}

export function spanKey(span: Pick<Span, 'ruleId' | 'start' | 'end'>): string {
  return `${span.ruleId}:${span.start}:${span.end}`;
}
