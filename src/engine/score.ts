import type { Span } from './types';

export type Grade = '낮음' | '보통' | '높음';

/** 가중치 공식. 바꾸면 test/score.test.ts가 깨져야 한다. */
export const WEIGHTS = {
  S1: 3,
  S2: 2,
  S3: 1,
  change: 2,
  conditional: 1,
} as const;

export const GRADE_LIMITS = { low: 1, mid: 3 } as const;

export function spanWeight(span: Pick<Span, 'source' | 'severity' | 'tier'>): number {
  if (span.source === 'lexicon') return span.tier ? WEIGHTS[span.tier] : 0;
  return span.severity ? WEIGHTS[span.severity] : 0;
}

export interface Score {
  total: number;
  per100: number;
  grade: Grade;
}

/** 100자당 점수 = 가중치 합 / 글자 수(공백 제외) × 100. */
export function computeScore(spans: Pick<Span, 'weight'>[], text: string): Score {
  const total = spans.reduce((n, s) => n + s.weight, 0);
  const chars = text.replace(/\s/g, '').length;
  const per100 = chars === 0 ? 0 : Math.round((total / chars) * 10000) / 100;
  const grade: Grade = per100 < GRADE_LIMITS.low ? '낮음' : per100 < GRADE_LIMITS.mid ? '보통' : '높음';
  return { total, per100, grade };
}
