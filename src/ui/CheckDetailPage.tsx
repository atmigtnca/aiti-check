import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuthState } from '../auth/useAuth';
import { type CheckRecord, formatDay } from '../history/checkModel';
import { describeCheckError } from '../history/checkRepository';
import { useCheckRepository } from '../history/useChecks';
import { useStore } from '../state/useAnalysisStore';
import { useDocumentTitle } from './documentTitle';

type LoadState =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'error'; message: string }
  | { status: 'ready'; record: CheckRecord };

export function CheckDetailPage() {
  const { id = '' } = useParams();
  const { user } = useAuthState();
  const repository = useCheckRepository();
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useDocumentTitle(state.status === 'ready' ? state.record.title : '기록 상세');

  useEffect(() => {
    if (!user) return;
    let alive = true;
    setState({ status: 'loading' });
    repository
      .get(user.uid, id)
      .then((record) => {
        if (alive) setState(record ? { status: 'ready', record } : { status: 'missing' });
      })
      .catch((error: unknown) => {
        if (alive) setState({ status: 'error', message: describeCheckError(error) });
      });
    return () => {
      alive = false;
    };
  }, [repository, user, id, attempt]);

  if (!user) return null;

  return (
    <section className="card">
      <div className="row spread">
        <h2>기록 상세</h2>
        <Link to="/me">목록으로</Link>
      </div>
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
      {state.status === 'missing' && (
        <>
          <p className="muted">기록을 찾을 수 없습니다. 이미 삭제되었을 수 있습니다.</p>
          <Link to="/me">목록으로</Link>
        </>
      )}
      {state.status === 'ready' && (
        <RecordView
          key={state.record.id}
          record={state.record}
          uid={user.uid}
          onSaved={(next) => setState({ status: 'ready', record: next })}
        />
      )}
    </section>
  );
}

function RecordView({ record, uid, onSaved }: { record: CheckRecord; uid: string; onSaved: (next: CheckRecord) => void }) {
  const navigate = useNavigate();
  const store = useStore();
  const [copyStatus, setCopyStatus] = useState<{ tone: 'good' | 'warn'; text: string } | null>(null);

  async function copyOriginal(): Promise<void> {
    try {
      if (!navigator.clipboard) throw new Error('클립보드를 쓸 수 없습니다.');
      await navigator.clipboard.writeText(record.text);
      setCopyStatus({ tone: 'good', text: '원문을 복사했습니다.' });
    } catch {
      setCopyStatus({ tone: 'warn', text: '복사하지 못했습니다. 원문을 직접 선택해 복사해 주세요.' });
    }
  }

  return (
    <>
      <h3>{record.title}</h3>
      <p className="muted">
        {record.genre} · {formatDay(record.createdAt)} 저장 · {formatDay(record.updatedAt)} 수정
      </p>
      <p className="score">
        점수 <strong>{record.score}</strong> / 100자 · 등급 <strong className={`grade-${record.grade}`}>{record.grade}</strong> · 걸린 곳{' '}
        {record.hitCount}개
      </p>
      <h3>원문</h3>
      <p className="original">{record.text}</p>
      <div className="row">
        <button type="button" onClick={() => void copyOriginal()}>
          원문 복사
        </button>
        {copyStatus && (
          <p role={copyStatus.tone === 'warn' ? 'alert' : 'status'} className={copyStatus.tone}>
            {copyStatus.text}
          </p>
        )}
      </div>
      <h3>걸린 항목</h3>
      {record.topHits.length === 0 ? (
        <p className="muted">걸린 항목이 없습니다.</p>
      ) : (
        <ol className="hits">
          {record.topHits.map((hit, index) => (
            <li key={`${hit.ruleId}-${index}`}>
              문장 {hit.sentence} · {hit.ruleId} {hit.label}
            </li>
          ))}
        </ol>
      )}
      <TitleEditor record={record} uid={uid} onSaved={onSaved} />
      <div className="row">
        <button
          type="button"
          onClick={() => {
            store.recheck(record.text, record.genre);
            navigate('/');
          }}
        >
          다시 검사
        </button>
        <DeleteAction record={record} uid={uid} />
      </div>
    </>
  );
}

function TitleEditor({ record, uid, onSaved }: { record: CheckRecord; uid: string; onSaved: (next: CheckRecord) => void }) {
  const repository = useCheckRepository();
  const [title, setTitle] = useState(record.title);
  const [memo, setMemo] = useState(record.memo);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ tone: 'good' | 'warn'; text: string } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setMessage(null);
    try {
      const next = await repository.update(uid, record.id, { title, memo });
      onSaved(next);
      setMessage({ tone: 'good', text: '저장되었습니다.' });
    } catch (caught) {
      setMessage({ tone: 'warn', text: describeCheckError(caught) });
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="editor" onSubmit={(event) => void submit(event)}>
      <h3>제목·메모 수정</h3>
      <label htmlFor="record-title">제목</label>
      <input id="record-title" value={title} onChange={(event) => setTitle(event.target.value)} />
      <label htmlFor="record-memo">메모</label>
      <textarea id="record-memo" rows={3} value={memo} onChange={(event) => setMemo(event.target.value)} />
      {message && (
        <p role={message.tone === 'warn' ? 'alert' : 'status'} className={message.tone}>
          {message.text}
        </p>
      )}
      <button type="submit" className="primary" disabled={pending}>
        {pending ? '저장 중…' : '저장'}
      </button>
    </form>
  );
}

function DeleteAction({ record, uid }: { record: CheckRecord; uid: string }) {
  const repository = useCheckRepository();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const wasConfirming = useRef(false);

  useEffect(() => {
    if (confirming) confirmRef.current?.focus();
    else if (wasConfirming.current) triggerRef.current?.focus();
    wasConfirming.current = confirming;
  }, [confirming]);

  async function remove(): Promise<void> {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      await repository.remove(uid, record.id);
      navigate('/me', { replace: true });
    } catch (caught) {
      setError(describeCheckError(caught));
      setPending(false);
    }
  }

  if (!confirming) {
    return (
      <button ref={triggerRef} type="button" onClick={() => setConfirming(true)}>
        삭제
      </button>
    );
  }

  return (
    <div
      className="confirm"
      role="group"
      aria-label="삭제 확인"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !pending) setConfirming(false);
      }}
    >
      <p>정말 삭제할까요? 되돌릴 수 없습니다.</p>
      <button ref={confirmRef} type="button" className="danger" onClick={() => void remove()} disabled={pending}>
        {pending ? '삭제 중…' : '삭제'}
      </button>
      <button type="button" onClick={() => setConfirming(false)} disabled={pending}>
        취소
      </button>
      {error && (
        <p role="alert" className="warn">
          {error}
        </p>
      )}
    </div>
  );
}
