import { GENRES, type Genre } from '../engine/types';
import type { Grade } from '../engine/score';
import type { CheckSummary } from './checkModel';
import { filterChecks } from './filterChecks';

export type GenreFilter = Genre | '전체';
export type GradeFilter = Grade | '전체';

export const GENRE_FILTERS: readonly GenreFilter[] = ['전체', ...GENRES];
export const GRADE_FILTERS: readonly GradeFilter[] = ['전체', '높음', '보통', '낮음'];

export function narrowChecks(
  records: readonly CheckSummary[],
  query: string,
  genre: GenreFilter,
  grade: GradeFilter,
): CheckSummary[] {
  return filterChecks(records, query).filter(
    (record) => (genre === '전체' || record.genre === genre) && (grade === '전체' || record.grade === grade),
  );
}

export function hasRecordFilter(query: string, genre: GenreFilter, grade: GradeFilter): boolean {
  return query.trim() !== '' || genre !== '전체' || grade !== '전체';
}
