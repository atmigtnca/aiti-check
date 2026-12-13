import { spanGroups } from '../engine/overlaps';
import type { AnalysisResult } from '../engine/pipeline';
import type { DocumentWarning, Genre, Span } from '../engine/types';

export type Target = 'ChatGPT' | 'Claude' | 'Gemini' | '기타';
export type Intensity = '가볍게' | '보통';
export const TARGETS: Target[] = ['ChatGPT', 'Claude', 'Gemini', '기타'];
export const INTENSITIES: Intensity[] = ['가볍게', '보통'];

export interface FixItem {
  ruleId: string;
  sentence: number;
  sentenceText: string;
  expression: string;
  ruleName: string;
  prescriptions: readonly string[];
  points: number;
}

export interface FixGroup {
  sentence: number;
  sentenceText: string;
  items: FixItem[];
}

export const DEFAULT_PRESERVE_RULES = [
  '사실·숫자·날짜·고유명사·따옴표 안 인용은 그대로 둔다.',
  '"~할 수 있다"를 단정으로 바꾸지 않는다.',
  '아래 목록에 표시한 곳만 고친다.',
  '전체 변경은 30% 이하로 한다.',
  '문장 수와 순서, 문단 나눔을 그대로 둔다.',
  '원문에 없는 사실·예시·수치·시점을 더하지 않는다.',
  '존댓말·반말과 부정·긍정 방향을 바꾸지 않는다.',
  '고친 문장에 다른 AI 티 표현을 새로 넣지 않는다.',
];

export const MARKUP_PRESERVE_RULES = ['코드 블록·표·링크 주소·HTML 태그는 손대지 않고 그대로 둔다.'];

export interface RewritePrompt {
  target: Target;
  intensity: Intensity;
  genre: Genre;
  preserveRules: string[];
  warnings: DocumentWarning[];
  items: FixItem[];
  ignoredCount: number;
  original: string;
}

export class MissingStepError extends Error {
  constructor(readonly missing: string[]) {
    super(`프롬프트 필수 단계가 빠졌습니다: ${missing.join(', ')}`);
  }
}

export class PromptBuilder {
  private target?: Target;
  private intensity?: Intensity;
  private genre?: Genre;
  private preserveRules?: string[];
  private warnings?: DocumentWarning[];
  private items?: FixItem[];
  private ignoredCount?: number;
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
  withWarnings(warnings: DocumentWarning[]): this {
    this.warnings = warnings;
    return this;
  }
  withItems(items: FixItem[]): this {
    this.items = items;
    return this;
  }
  withIgnoredCount(count: number): this {
    this.ignoredCount = count;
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
      warnings: this.warnings ?? [],
      items: this.items!,
      ignoredCount: this.ignoredCount ?? 0,
      original: this.original!,
    };
  }
}

export function fixItemsFrom(result: AnalysisResult, ignored: ReadonlySet<string> = new Set()): FixItem[] {
  const items: FixItem[] = [];
  for (const sentence of result.doc.sentences()) {
    const spans = sentence.spans().filter((span) => !ignored.has(spanKey(span)));
    for (const group of spanGroups(spans)) {
      const labels: string[] = [];
      const prescriptions: string[] = [];
      const expressions: string[] = [];
      for (const span of group.members) {
        const label = `${span.ruleId} ${span.name}`;
        if (!labels.includes(label)) labels.push(label);
        const prescription = span.prescription.trim();
        if (prescription !== '' && !prescriptions.includes(prescription)) prescriptions.push(prescription);
        const expression = span.text.replaceAll('"', "'");
        if (!expressions.includes(expression)) expressions.push(expression);
      }
      items.push({
        sentence: sentence.index,
        sentenceText: sentence.text.replaceAll('"', "'"),
        expression: expressions.join(' / '),
        ruleId: group.leader.ruleId,
        ruleName: labels.join(' · '),
        prescriptions,
        points: group.leader.weight,
      });
    }
  }
  return items;
}

export function fixGroups(items: FixItem[]): FixGroup[] {
  const groups = new Map<number, FixGroup>();
  for (const item of items) {
    const group = groups.get(item.sentence);
    if (group) group.items.push(item);
    else groups.set(item.sentence, { sentence: item.sentence, sentenceText: item.sentenceText, items: [item] });
  }
  return [...groups.values()];
}

export function spanKey(span: Pick<Span, 'ruleId' | 'start' | 'end'>): string {
  return `${span.ruleId}:${span.start}:${span.end}`;
}
