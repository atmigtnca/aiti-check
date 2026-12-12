import type { Span } from './types';

export type Grade = '낮음' | '보통' | '높음';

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

export function computeScore(spans: Pick<Span, 'weight'>[], text: string): Score {
  const total = spans.reduce((n, s) => n + s.weight, 0);
  const chars = text.replace(/\s/g, '').length;
  const per100 = chars === 0 ? 0 : Math.round((total / chars) * 10000) / 100;
  const grade: Grade = per100 < GRADE_LIMITS.low ? '낮음' : per100 < GRADE_LIMITS.mid ? '보통' : '높음';
  return { total, per100, grade };
}
