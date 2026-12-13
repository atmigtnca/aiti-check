import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { connectionNotice, retryPlan, waitsForConnection } from './retryPolicy';

export type FailureAction = { kind: 'retry' } | { kind: 'link'; label: string; to: string };

const ACTIONS: Readonly<Record<string, FailureAction>> = {
  'permission-denied': { kind: 'link', label: '다른 계정으로 로그인', to: '/login' },
  unauthenticated: { kind: 'link', label: '로그인', to: '/login' },
  'not-found': { kind: 'link', label: '내 기록으로', to: '/me' },
};

export function failureAction(code: string): FailureAction {
  return ACTIONS[code] ?? { kind: 'retry' };
}

function browserOnline(): boolean {
  return typeof navigator === 'undefined' ? true : navigator.onLine !== false;
}

export function LoadFailure({ message, code, onRetry }: { message: string; code: string; onRetry: () => void }) {
  const action = failureAction(code);
  const [online, setOnline] = useState(browserOnline);
  const retryRef = useRef(onRetry);
  retryRef.current = onRetry;
  const waits = action.kind === 'retry' && waitsForConnection(code);
  const plan = action.kind === 'retry' ? retryPlan(code, online) : 'manual';
  const notice = connectionNotice(plan);

  useEffect(() => {
    if (!waits) return;
    const sync = (): void => setOnline(browserOnline());
    const retryWhenBack = (): void => {
      const now = browserOnline();
      setOnline(now);
      if (now) retryRef.current();
    };
    window.addEventListener('online', retryWhenBack);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', retryWhenBack);
      window.removeEventListener('offline', sync);
    };
  }, [waits]);

  return (
    <>
      <p role="alert" className="warn">
        {message}
      </p>
      {notice && (
        <p role="status" className="muted" data-testid="connection-wait">
          {notice}
        </p>
      )}
      {action.kind === 'retry' ? (
        <button type="button" className="btn btn--secondary" onClick={() => retryRef.current()}>
          다시 시도
        </button>
      ) : (
        <Link className="btn btn--secondary" to={action.to}>
          {action.label}
        </Link>
      )}
    </>
  );
}
