import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthState } from '../auth/useAuth';
import { type CheckSummary, formatDay } from '../history/checkModel';
import { describeCheckError } from '../history/checkRepository';
import { filterChecks } from '../history/filterChecks';
import { paginate } from '../history/paginate';
import { CHECK_SORTS, type CheckSort, sortChecks } from '../history/sortChecks';
import { useCheckRepository } from '../history/useChecks';
import { useDocumentTitle } from './documentTitle';

type ListState =
  | { status: 'loading' }
  | { status: 'ready'; records: CheckSummary[] }
  | { status: 'error'; message: string };

export function MePage() {
  useDocumentTitle('내 기록');
  const { user } = useAuthState();
  const repository = useCheckRepository();
  const [state, setState] = useState<ListState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<CheckSort>('newest');
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    setState({ status: 'loading' });
    repository
      .list(user.uid)
      .then((records) => {
        if (alive) setState({ status: 'ready', records });
      })
      .catch((error: unknown) => {
        if (alive) setState({ status: 'error', message: describeCheckError(error) });
      });
    return () => {
      alive = false;
    };
  }, [repository, user, attempt]);

  const visible = state.status === 'ready' ? sortChecks(filterChecks(state.records, query), sort) : [];
  const shown = paginate(visible, page);

  return (
    <section className="card">
      <h2>내 기록</h2>
      {state.status === 'loading' && <p className="muted">기록을 불러오는 중…</p>}
      {state.status === 'error' && (
        <>
          <p role="alert" className="warn">
            {state.message}
          </p>
          <button type="button" onClick={() => setAttempt((n) => n + 1)}>
            다시 시도
          </button>
        </>
      )}
      {state.status === 'ready' && state.records.length === 0 && (
        <p className="muted">
          아직 저장한 기록이 없습니다. <Link to="/">검사 화면</Link>에서 글을 검사하고 저장해 보세요.
        </p>
      )}
      {state.status === 'ready' && state.records.length > 0 && (
        <>
          <p className="muted" aria-live="polite">
            기록 {state.records.length}개{query.trim() !== '' && ` · 찾은 기록 ${visible.length}개`}
          </p>
          <div className="row">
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
          </div>
          {visible.length === 0 ? (
            <p className="muted">“{query.trim()}”와 맞는 기록이 없습니다.</p>
          ) : (
            <ul className="records">
              {shown.items.map((record) => (
                <li key={record.id}>
                  <Link to={`/me/${record.id}`} className="record">
                    <span className="record-title">{record.title}</span>
                    {record.memo !== '' && <span className="record-memo">{record.memo}</span>}
                    <span className="muted">
                      {record.genre} · {record.score}점 · {record.grade} · 걸린 곳 {record.hitCount}개 · {formatDay(record.createdAt)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {shown.pageCount > 1 && (
            <nav className="row pager" aria-label="기록 쪽">
              <button type="button" onClick={() => setPage(shown.page - 1)} disabled={shown.page === 1}>
                이전 쪽
              </button>
              <span className="muted" aria-live="polite">
                {shown.page} / {shown.pageCount}쪽 · {shown.total}건
              </span>
              <button type="button" onClick={() => setPage(shown.page + 1)} disabled={shown.page === shown.pageCount}>
                다음 쪽
              </button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
