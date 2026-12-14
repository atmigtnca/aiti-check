import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthState } from '../auth/useAuth';
import { type CheckSummary, formatDay } from '../history/checkModel';
import { describeCheckError } from '../history/checkRepository';
import {
  GENRE_FILTERS,
  type GenreFilter,
  GRADE_FILTERS,
  type GradeFilter,
  hasRecordFilter,
  narrowChecks,
} from '../history/recordFilters';
import { listCriteria } from '../history/exportCriteria';
import { markdownList } from '../history/listExport';
import { paginate } from '../history/paginate';
import { recordStats } from '../history/recordStats';
import { useLoadable } from '../history/useLoadable';
import { LoadFailure } from './LoadFailure';
import { SearchText } from './SearchText';
import { CHECK_SORTS, type CheckSort, sortChecks } from '../history/sortChecks';
import { useCheckRepository } from '../history/useChecks';
import { TrashIcon } from './icons';
import { useDocumentTitle } from './documentTitle';
import { dayStamp, downloadText } from './download';
import { useToast } from './toast';
import { scoreText } from './scoreText';

export function MePage() {
  useDocumentTitle('내 기록');
  const { user } = useAuthState();
  const repository = useCheckRepository();
  const { notify } = useToast();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<CheckSort>('newest');
  const [genreFilter, setGenreFilter] = useState<GenreFilter>('전체');
  const [gradeFilter, setGradeFilter] = useState<GradeFilter>('전체');
  const [page, setPage] = useState(1);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const { state, retry, change } = useLoadable(
    user ? () => repository.list(user.uid) : null,
    [repository, user],
    describeCheckError,
  );
  const records: CheckSummary[] = state.status === 'ready' ? state.value : [];
  const filtered = state.status === 'ready' ? narrowChecks(records, query, genreFilter, gradeFilter) : [];
  const visible = sortChecks(filtered, sort);
  const shown = paginate(visible, page);
  const stats = recordStats(visible);
  const narrowed = hasRecordFilter(query, genreFilter, gradeFilter);
  const conditions = [
    query.trim() !== '' && `찾기 “${query.trim()}”`,
    genreFilter !== '전체' && `장르 ${genreFilter}`,
    gradeFilter !== '전체' && `등급 ${gradeFilter}`,
  ].filter((label): label is string => typeof label === 'string');
  const clearConditions = (): void => {
    setQuery('');
    setGenreFilter('전체');
    setGradeFilter('전체');
    setPage(1);
  };

  const downloadList = (): void => {
    try {
      const criteria = listCriteria({ query, genre: genreFilter, grade: gradeFilter, sort });
      downloadText(`ai-ti-records-${dayStamp()}.md`, markdownList(visible, Date.now(), criteria), 'text/markdown;charset=utf-8');
      notify('기록 목록을 내려받았습니다.');
    } catch {
      notify('기록 목록을 만들지 못했습니다. 잠시 후 다시 시도해 주세요.', 'warn');
    }
  };

  const remove = async (record: CheckSummary) => {
    if (!user || removing !== null) return;
    setRemoving(record.id);
    setRemoveError(null);
    try {
      await repository.remove(user.uid, record.id);
      change((list) => list.filter((item) => item.id !== record.id));
      setConfirmId(null);
      notify('기록을 삭제했습니다.');
    } catch (caught) {
      setRemoveError(describeCheckError(caught));
    } finally {
      setRemoving(null);
    }
  };

  return (
    <section className="panel panel--flat">
      <div className="panel-head">
        <h2>내 기록</h2>
      </div>
      {state.status === 'loading' && <p className="muted">기록을 불러오는 중…</p>}
      {state.status === 'error' && <LoadFailure message={state.message} code={state.code} onRetry={retry} />}
      {state.status === 'ready' && records.length === 0 && (
        <p className="muted">
          아직 저장한 기록이 없습니다. <Link to="/">검사 화면</Link>에서 글을 검사하고 저장해 보세요.
        </p>
      )}
      {state.status === 'ready' && records.length > 0 && (
        <>
          <p className="muted" aria-live="polite">
            기록 {records.length}개{hasRecordFilter(query, genreFilter, gradeFilter) && ` · 찾은 기록 ${visible.length}개`}
          </p>
          {stats && (
            <>
              <p className="muted" data-testid="record-stats">
                {narrowed ? '고른 조건 기준 · ' : ''}평균 {scoreText(stats.averageScore)}점 · 가장 높은 {scoreText(stats.bestScore)}점 · 가장 낮은 {scoreText(stats.worstScore)}점 · 걸린 곳 합계{' '}
                {stats.totalHits}개
              </p>
              <p className="muted" data-testid="record-grades">
                {narrowed ? '고른 조건 기준 · ' : ''}등급 낮음 {stats.grades['낮음']}개 · 보통 {stats.grades['보통']}개 · 높음 {stats.grades['높음']}개
              </p>
            </>
          )}
          {stats && stats.genres.length > 0 && (
            <p className="muted" data-testid="record-genres">
              장르별 평균:{' '}
              {stats.genres.map((tally) => `${tally.genre} ${tally.count}개 ${scoreText(tally.averageScore)}점`).join(' · ')}
            </p>
          )}
          <div className="row record-filters">
            <label htmlFor="record-search">기록 찾기</label>
            <input
              id="record-search"
              type="search"
              value={query}
              placeholder="제목이나 메모로 찾기"
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
            />
            <label htmlFor="record-genre">장르</label>
            <select
              id="record-genre"
              value={genreFilter}
              onChange={(event) => {
                setGenreFilter(event.target.value as GenreFilter);
                setPage(1);
              }}
            >
              {GENRE_FILTERS.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
            <label htmlFor="record-grade">등급</label>
            <select
              id="record-grade"
              value={gradeFilter}
              onChange={(event) => {
                setGradeFilter(event.target.value as GradeFilter);
                setPage(1);
              }}
            >
              {GRADE_FILTERS.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
            <label htmlFor="record-sort">정렬</label>
            <select
              id="record-sort"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value as CheckSort);
                setPage(1);
              }}
            >
              {CHECK_SORTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <button type="button" className="btn btn--secondary btn--sm" onClick={downloadList} disabled={visible.length === 0}>
              목록 내려받기
            </button>
          </div>
          {visible.length === 0 ? (
            <div className="empty-filter" data-testid="record-empty">
              <p className="muted">
                {conditions.length > 0
                  ? `지금 조건(${conditions.join(' · ')})과 맞는 기록이 없습니다.`
                  : '보여 줄 기록이 없습니다.'}
              </p>
              {conditions.length > 0 && (
                <button type="button" className="btn btn--ghost btn--sm" onClick={clearConditions}>
                  조건 지우기
                </button>
              )}
            </div>
          ) : (
            <ul className="records">
              {shown.items.map((record) => (
                <li key={record.id}>
                  <div className="record-row">
                    <Link to={`/me/${record.id}`} className="record">
                      <span className="record-title">
                        <SearchText text={record.title} query={query} />
                      </span>
                      {record.memo !== '' && (
                        <span className="record-memo">
                          <SearchText text={record.memo} query={query} />
                        </span>
                      )}
                      <span className="muted">
                        {record.genre} · {scoreText(record.score)}점 · {record.grade} · 걸린 곳 {record.hitCount}개 · {formatDay(record.createdAt)}
                        {record.archived && <span className="badge record-archived"> 보관됨</span>}
                      </span>
                    </Link>
                    {confirmId === record.id ? (
                      <div className="row record-actions" role="group" aria-label="기록 삭제 확인">
                        <button type="button" className="btn btn--danger-solid btn--sm" onClick={() => void remove(record)} disabled={removing === record.id}>
                          <TrashIcon size={15} />
                          {removing === record.id ? '삭제 중…' : '삭제'}
                        </button>
                        <button type="button" className="btn btn--secondary btn--sm" onClick={() => setConfirmId(null)} disabled={removing === record.id}>
                          취소
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm record-actions"
                        onClick={() => setConfirmId(record.id)}
                        aria-label={`${record.title} 삭제`}
                      >
                        <TrashIcon size={15} />
                        삭제
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {removeError && (
            <p role="alert" className="warn">
              {removeError}
            </p>
          )}
          {shown.pageCount > 1 && (
            <nav className="row pager" aria-label="기록 쪽">
              <button type="button" className="btn btn--secondary btn--sm" onClick={() => setPage(shown.page - 1)} disabled={shown.page === 1}>
                이전 쪽
              </button>
              <span className="muted" aria-live="polite">
                {shown.page} / {shown.pageCount}쪽 · {shown.total}건
              </span>
              <button type="button" className="btn btn--secondary btn--sm" onClick={() => setPage(shown.page + 1)} disabled={shown.page === shown.pageCount}>
                다음 쪽
              </button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
