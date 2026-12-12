import type { Grade } from '../engine/score';
import type { GenreFilter, GradeFilter } from './recordFilters';
import { CHECK_SORTS, type CheckSort } from './sortChecks';

export interface ListCriteria {
  query: string;
  genre: GenreFilter;
  grade: GradeFilter;
  sort: CheckSort;
}

const QUERY_DISPLAY_LIMIT = 40;

function shownQuery(query: string): string {
  const trimmed = query.trim();
  const chars = [...trimmed];
  if (chars.length <= QUERY_DISPLAY_LIMIT) return trimmed;
  return `${chars.slice(0, QUERY_DISPLAY_LIMIT).join('')}…`;
}

export function listCriteria({ query, genre, grade, sort }: ListCriteria): string {
  const parts: string[] = [];
  const visibleQuery = shownQuery(query);
  if (visibleQuery !== '') parts.push(`찾기 “${visibleQuery}”`);
  if (genre !== '전체') parts.push(`장르 ${genre}`);
  if (grade !== '전체') parts.push(`등급 ${grade}`);
  const filters = parts.length === 0 ? '조건 없음' : parts.join(' · ');
  const sortLabel = CHECK_SORTS.find((option) => option.value === sort)?.label ?? '';
  return `${filters} · 정렬 ${sortLabel}`;
}
