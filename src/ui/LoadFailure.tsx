import { Link } from 'react-router-dom';

export type FailureAction = { kind: 'retry' } | { kind: 'link'; label: string; to: string };

const ACTIONS: Readonly<Record<string, FailureAction>> = {
  'permission-denied': { kind: 'link', label: '다른 계정으로 로그인', to: '/login' },
  unauthenticated: { kind: 'link', label: '로그인', to: '/login' },
  'not-found': { kind: 'link', label: '내 기록으로', to: '/me' },
};

export function failureAction(code: string): FailureAction {
  return ACTIONS[code] ?? { kind: 'retry' };
}

export function LoadFailure({ message, code, onRetry }: { message: string; code: string; onRetry: () => void }) {
  const action = failureAction(code);
  return (
    <>
      <p role="alert" className="warn">
        {message}
      </p>
      {action.kind === 'retry' ? (
        <button type="button" onClick={onRetry}>
          다시 시도
        </button>
      ) : (
        <Link to={action.to}>{action.label}</Link>
      )}
    </>
  );
}
