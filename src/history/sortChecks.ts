import type { CheckSummary } from './checkModel';

export type CheckSort = 'newest' | 'score' | 'title' | 'hits';

export const CHECK_SORTS: { value: CheckSort; label: string }[] = [
  { value: 'newest', label: '최신순' },
  { value: 'score', label: '점수 높은 순' },
  { value: 'hits', label: '지적 많은 순' },
  { value: 'title', label: '제목순' },
];

const finiteOrZero = (value: number): number => (Number.isFinite(value) ? value : 0);
const createdOf = (record: CheckSummary): number => finiteOrZero(record.createdAt);
const scoreOf = (record: CheckSummary): number => finiteOrZero(record.score);
const hitsOf = (record: CheckSummary): number => Math.max(0, finiteOrZero(record.hitCount));
const titleOf = (record: CheckSummary): string => (typeof record.title === 'string' ? record.title : '');

export function sortChecks(records: readonly CheckSummary[], sort: CheckSort): CheckSummary[] {
  const sorted = [...records];
  if (sort === 'score') return sorted.sort((a, b) => scoreOf(b) - scoreOf(a) || createdOf(b) - createdOf(a));
  if (sort === 'hits') return sorted.sort((a, b) => hitsOf(b) - hitsOf(a) || createdOf(b) - createdOf(a));
  if (sort === 'title') return sorted.sort((a, b) => titleOf(a).localeCompare(titleOf(b), 'ko') || createdOf(b) - createdOf(a));
  return sorted.sort((a, b) => createdOf(b) - createdOf(a));
}
