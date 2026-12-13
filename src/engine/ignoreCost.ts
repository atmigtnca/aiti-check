import type { Score } from './score';
import type { Span } from './types';

export interface IgnoreCost {
  ignoredCount: number;
  restoredHits: number;
  restoredScore: Score;
  gain: number;
}

const round2 = (value: number): number => Math.round(value * 100) / 100;

export function ignoreCost(
  counted: { spans: readonly Span[]; score: Score },
  all: { spans: readonly Span[]; score: Score },
): IgnoreCost | null {
  const ignoredCount = all.spans.length - counted.spans.length;
  if (ignoredCount <= 0) return null;
  return {
    ignoredCount,
    restoredHits: all.spans.length,
    restoredScore: all.score,
    gain: round2(all.score.per100 - counted.score.per100),
  };
}
