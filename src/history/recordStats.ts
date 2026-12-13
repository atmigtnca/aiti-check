import type { Grade } from '../engine/score';
import type { CheckSummary } from './checkModel';

export interface GenreTally {
  genre: string;
  count: number;
  averageScore: number;
}

export interface RecordStats {
  count: number;
  averageScore: number;
  bestScore: number;
  worstScore: number;
  totalHits: number;
  grades: Record<Grade, number>;
  genres: GenreTally[];
}

const GRADES: readonly Grade[] = ['낮음', '보통', '높음'];

function finiteScore(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

function tallyGenres(records: readonly CheckSummary[]): GenreTally[] {
  const sums = new Map<string, { count: number; score: number }>();
  for (const record of records) {
    const entry = sums.get(record.genre) ?? { count: 0, score: 0 };
    sums.set(record.genre, { count: entry.count + 1, score: entry.score + finiteScore(record.score) });
  }
  return [...sums.entries()]
    .map(([genre, { count, score }]) => ({ genre, count, averageScore: Math.round((score / count) * 10) / 10 }))
    .sort((left, right) => right.count - left.count || left.genre.localeCompare(right.genre, 'ko'));
}

export function recordStats(records: readonly CheckSummary[]): RecordStats | null {
  if (records.length === 0) return null;
  const grades: Record<Grade, number> = { 낮음: 0, 보통: 0, 높음: 0 };
  let sum = 0;
  let totalHits = 0;
  let bestScore = finiteScore(records[0].score);
  let worstScore = finiteScore(records[0].score);
  for (const record of records) {
    const score = finiteScore(record.score);
    sum += score;
    totalHits += Number.isFinite(record.hitCount) ? Math.max(0, Math.trunc(record.hitCount)) : 0;
    if ((GRADES as readonly string[]).includes(record.grade)) grades[record.grade] += 1;
    bestScore = Math.max(bestScore, score);
    worstScore = Math.min(worstScore, score);
  }
  return {
    count: records.length,
    averageScore: Math.round((sum / records.length) * 10) / 10,
    bestScore,
    worstScore,
    totalHits,
    grades,
    genres: tallyGenres(records),
  };
}
