import type { CheckSummary } from './checkModel';

export type CheckSort = 'newest' | 'score' | 'title' | 'hits';

export const CHECK_SORTS: { value: CheckSort; label: string }[] = [
  { value: 'newest', label: '최신순' },
  { value: 'score', label: '점수 높은 순' },
  { value: 'hits', label: '지적 많은 순' },
  { value: 'title', label: '제목순' },
];

export function sortChecks(records: readonly CheckSummary[], sort: CheckSort): CheckSummary[] {
  const sorted = [...records];
  if (sort === 'score') return sorted.sort((a, b) => b.score - a.score || b.createdAt - a.createdAt);
  if (sort === 'hits') return sorted.sort((a, b) => b.hitCount - a.hitCount || b.createdAt - a.createdAt);
  if (sort === 'title') return sorted.sort((a, b) => a.title.localeCompare(b.title, 'ko') || b.createdAt - a.createdAt);
  return sorted.sort((a, b) => b.createdAt - a.createdAt);
}
