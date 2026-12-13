import { GENRES, type Genre } from '../engine/types';
import type { Grade } from '../engine/score';
import type { CheckSummary } from './checkModel';
import { filterChecks } from './filterChecks';

export type GenreFilter = Genre | '전체';
export type GradeFilter = Grade | '전체';

export const GENRE_FILTERS: readonly GenreFilter[] = ['전체', ...GENRES];
export const GRADE_FILTERS: readonly GradeFilter[] = ['전체', '높음', '보통', '낮음'];

function wholeGenreFilter(genre: GenreFilter): GenreFilter {
  return GENRE_FILTERS.includes(genre) ? genre : '전체';
}

function wholeGradeFilter(grade: GradeFilter): GradeFilter {
  return GRADE_FILTERS.includes(grade) ? grade : '전체';
}

export function narrowChecks(
  records: readonly CheckSummary[],
  query: string,
  genre: GenreFilter,
  grade: GradeFilter,
): CheckSummary[] {
  const genreFilter = wholeGenreFilter(genre);
  const gradeFilter = wholeGradeFilter(grade);
  return filterChecks(records, query).filter(
    (record) =>
      (genreFilter === '전체' || record.genre === genreFilter) &&
      (gradeFilter === '전체' || record.grade === gradeFilter),
  );
}

export function hasRecordFilter(query: string, genre: GenreFilter, grade: GradeFilter): boolean {
  const text = typeof query === 'string' ? query.trim() : '';
  return text !== '' || wholeGenreFilter(genre) !== '전체' || wholeGradeFilter(grade) !== '전체';
}
