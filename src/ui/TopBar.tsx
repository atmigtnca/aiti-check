import { Link } from 'react-router-dom';
import { useAuthState, useAuthStore } from '../auth/useAuth';

export function TopBar() {
  const { status, user } = useAuthState();
  const store = useAuthStore();
  return (
    <header className="topbar">
      <Link to="/" className="brand">
        AI 티 검사기
      </Link>
      <div className="auth">
        {status === 'restoring' && <span className="muted">로그인 확인 중…</span>}
        {status === 'signedOut' && (
          <Link to="/login" className="button">
            로그인
          </Link>
        )}
        {status === 'signedIn' && user && (
          <>
            <Link to="/me">{user.email}</Link>
            <button type="button" onClick={() => void store.signOut()}>
              로그아웃
            </button>
          </>
        )}
      </div>
    </header>
  );
}
