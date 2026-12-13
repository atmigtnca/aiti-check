import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthState, useAuthStore } from '../auth/useAuth';
import { authErrorMessage } from '../firebase/errors';
import { APP_VERSION } from '../version';
import { SITE_TITLE } from './documentTitle';
import { NewVersionNotice } from './NewVersionNotice';

export function TopBar() {
  const { status, user } = useAuthState();
  const store = useAuthStore();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function leave(): Promise<void> {
    if (signingOut) return;
    setSigningOut(true);
    setError(null);
    try {
      await store.signOut();
    } catch (caught) {
      setError(authErrorMessage(caught));
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <>
      <header className="topbar">
        <h1 className="brand">
          <Link to="/">{SITE_TITLE}</Link>
        </h1>
        <div className="auth">
          <span className="muted" title="지금 쓰는 화면의 버전">
            v{APP_VERSION}
          </span>
          <Link to="/rules">검사 규칙</Link>
          {status === 'restoring' && <span className="muted">로그인 확인 중…</span>}
          {status === 'signedOut' && (
            <Link to="/login" className="button">
              로그인
            </Link>
          )}
          {status === 'signedIn' && user && (
            <>
              <Link to="/me">{user.email}</Link>
              <Link to="/settings">프로필</Link>
              <button type="button" onClick={() => void leave()} disabled={signingOut}>
                {signingOut ? '로그아웃 중…' : '로그아웃'}
              </button>
              {error && (
                <p role="alert" className="warn topbar-error">
                  {error}
                </p>
              )}
            </>
          )}
        </div>
      </header>
      <NewVersionNotice />
    </>
  );
}
