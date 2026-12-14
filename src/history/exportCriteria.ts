import type { Grade } from '../engine/score';
import { GENRE_FILTERS, GRADE_FILTERS, type GenreFilter, type GradeFilter } from './recordFilters';
import { CHECK_SORTS, type CheckSort } from './sortChecks';

export interface ListCriteria {
  query: string;
  genre: GenreFilter;
  grade: GradeFilter;
  sort: CheckSort;
}

const QUERY_DISPLAY_LIMIT = 40;
const QUERY_WHITESPACE = /[\s\x00-\x1f\x7f]+/gu;
const QUERY_INVISIBLE = /\p{Cf}/gu;
const QUERY_JOINERS = new Set([String.fromCodePoint(0x200c), String.fromCodePoint(0x200d)]);
const QUERY_QUOTES = /[“”]/g;
const graphemeSegmenter = new Intl.Segmenter('ko', { granularity: 'grapheme' });

function shownQuery(query: string): string {
  const text = typeof query === 'string' ? query : '';
  const folded = text
    .replace(QUERY_INVISIBLE, (char) => (QUERY_JOINERS.has(char) ? char : ''))
    .replace(QUERY_WHITESPACE, ' ')
    .trim()
    .replace(QUERY_QUOTES, '"');
  const graphemes = [...graphemeSegmenter.segment(folded)].map((part) => part.segment);
  if (graphemes.length <= QUERY_DISPLAY_LIMIT) return folded;
  return `${graphemes.slice(0, QUERY_DISPLAY_LIMIT).join('')}…`;
}

export function listCriteria({ query, genre, grade, sort }: ListCriteria): string {
  const parts: string[] = [];
  const visibleQuery = shownQuery(query);
  if (visibleQuery !== '') parts.push(`찾기 “${visibleQuery}”`);
  if (GENRE_FILTERS.includes(genre) && genre !== '전체') parts.push(`장르 ${genre}`);
  if (GRADE_FILTERS.includes(grade) && grade !== '전체') parts.push(`등급 ${grade}`);
  const filters = parts.length === 0 ? '조건 없음' : parts.join(' · ');
  const sortLabel = CHECK_SORTS.find((option) => option.value === sort)?.label ?? CHECK_SORTS[0]?.label ?? '';
  return `${filters} · 정렬 ${sortLabel}`;
}
