import type { Grade } from '../engine/score';
import type { CheckSummary } from './checkModel';

export interface RecordStats {
  count: number;
  averageScore: number;
  bestScore: number;
  worstScore: number;
  totalHits: number;
  grades: Record<Grade, number>;
}

export function recordStats(records: readonly CheckSummary[]): RecordStats | null {
  if (records.length === 0) return null;
  const grades: Record<Grade, number> = { 낮음: 0, 보통: 0, 높음: 0 };
  let sum = 0;
  let totalHits = 0;
  let bestScore = records[0].score;
  let worstScore = records[0].score;
  for (const record of records) {
    sum += record.score;
    totalHits += record.hitCount;
    grades[record.grade] += 1;
    bestScore = Math.max(bestScore, record.score);
    worstScore = Math.min(worstScore, record.score);
  }
  return {
    count: records.length,
    averageScore: Math.round((sum / records.length) * 10) / 10,
    bestScore,
    worstScore,
    totalHits,
    grades,
  };
}
