import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { purgeAndDeleteAccount } from '../auth/accountDeletion';
import { changePassword, PasswordChangeError } from '../auth/passwordChange';
import { useAuthState, useAuthStore } from '../auth/useAuth';
import { AuthError, authErrorMessage } from '../firebase/errors';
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
import { useRuleSetRepository } from '../rules/useRuleSets';
import { useProfileRepository } from '../profile/profileContext';
import { TrashIcon } from './icons';
import { useDocumentTitle } from './documentTitle';
import { dayStamp, downloadText } from './download';
import { useToast } from './toast';
import { scoreText } from './scoreText';

export function MePage() {
  useDocumentTitle('내 기록');
  const { user } = useAuthState();
  const store = useAuthStore();
  const navigate = useNavigate();
  const repository = useCheckRepository();
  const ruleSets = useRuleSetRepository();
  const profiles = useProfileRepository();
  const { notify } = useToast();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<CheckSort>('newest');
  const [genreFilter, setGenreFilter] = useState<GenreFilter>('전체');
  const [gradeFilter, setGradeFilter] = useState<GradeFilter>('전체');
  const [page, setPage] = useState(1);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [nextPassword, setNextPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordPending, setPasswordPending] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState<{ tone: 'good' | 'warn'; text: string } | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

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

  const changeOwnPassword = async (): Promise<void> => {
    if (!user || passwordPending) return;
    setPasswordPending(true);
    setPasswordNotice(null);
    try {
      await changePassword({
        current: currentPassword,
        next: nextPassword,
        confirm: confirmPassword,
        reauthenticate: (password) => store.reauthenticate(password),
        update: (password) => store.updatePassword(password),
      });
      setPasswordNotice({ tone: 'good', text: '비밀번호를 바꿨습니다. 다음 로그인부터 새 비밀번호를 쓰세요.' });
      setCurrentPassword('');
      setNextPassword('');
      setConfirmPassword('');
    } catch (caught) {
      setPasswordNotice({
        tone: 'warn',
        text: caught instanceof PasswordChangeError ? caught.message : authErrorMessage(caught),
      });
    } finally {
      setPasswordPending(false);
    }
  };

  const removeAccount = async (): Promise<void> => {
    if (!user || deleting || deletePassword === '') return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await purgeAndDeleteAccount({
        uid: user.uid,
        email: user.email ?? '',
        password: deletePassword,
        purgeChecks: (uid) => repository.removeAll(uid),
        purgeRuleSets: (uid) => ruleSets.removeOwned(uid),
        purgeProfile: (uid) => profiles.remove(uid),
        reauthenticate: (_email, password) => store.reauthenticate(password),
        deleteUser: () => store.deleteAccount(),
      });
      navigate('/login', { replace: true, state: { notice: '계정과 저장한 기록, 내 규칙을 모두 지웠습니다.' } });
    } catch (caught) {
      setDeleteError(caught instanceof AuthError ? authErrorMessage(caught) : describeCheckError(caught));
    } finally {
      setDeleting(false);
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
      {user && (
        <section className="account-settings" aria-labelledby="password-heading">
          <h3 id="password-heading">비밀번호 변경</h3>
          <label htmlFor="current-password">지금 비밀번호</label>
          <input
            id="current-password"
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
          />
          <label htmlFor="next-password">새 비밀번호</label>
          <input
            id="next-password"
            type="password"
            autoComplete="new-password"
            value={nextPassword}
            onChange={(event) => setNextPassword(event.target.value)}
          />
          <label htmlFor="confirm-password">새 비밀번호 확인</label>
          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
          />
          {passwordNotice && (
            <p role={passwordNotice.tone === 'warn' ? 'alert' : 'status'} className={passwordNotice.tone}>
              {passwordNotice.text}
            </p>
          )}
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => void changeOwnPassword()}
            disabled={passwordPending || currentPassword === '' || nextPassword === '' || confirmPassword === ''}
          >
            {passwordPending ? '바꾸는 중…' : '비밀번호 변경'}
          </button>
        </section>
      )}
      {user && (
        <section className="account-danger" aria-labelledby="account-danger-heading">
          <h3 id="account-danger-heading">계정 삭제</h3>
          {deleteOpen ? (
            <>
              <p>
                기록 {records.length}개와 내가 만든 규칙이 함께 지워지고, 같은 이메일로 다시 로그인할 수 없습니다. 되돌릴 수 없습니다.
              </p>
              <label htmlFor="delete-password">계정 비밀번호</label>
              <input
                id="delete-password"
                type="password"
                autoComplete="current-password"
                value={deletePassword}
                onChange={(event) => setDeletePassword(event.target.value)}
              />
              {deleteError && (
                <p role="alert" className="warn">
                  {deleteError}
                </p>
              )}
              <div className="row">
                <button type="button" className="btn btn--danger-solid" onClick={() => void removeAccount()} disabled={deleting || deletePassword === ''}>
                  <TrashIcon size={16} />
                  {deleting ? '지우는 중…' : '계정 영구 삭제'}
                </button>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => {
                    setDeleteOpen(false);
                    setDeletePassword('');
                    setDeleteError(null);
                  }}
                  disabled={deleting}
                >
                  취소
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="muted">계정을 지우면 기록과 내 규칙도 함께 지워지고 되돌릴 수 없습니다.</p>
              <button type="button" className="btn btn--danger" onClick={() => setDeleteOpen(true)}>
                <TrashIcon size={16} />
                계정 삭제
              </button>
            </>
          )}
        </section>
      )}
    </section>
  );
}
