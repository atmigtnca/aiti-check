import { type FormEvent, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../auth/useAuth';
import { authErrorMessage } from '../firebase/errors';
import { useDocumentTitle } from './documentTitle';

type Mode = 'signin' | 'signup';

interface LoginLocationState {
  readonly from?: { readonly pathname?: string };
}

export function LoginPage() {
  useDocumentTitle('로그인');
  const store = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const state = location.state as LoginLocationState | null;
  const destination = state?.from?.pathname ?? '/';

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      if (mode === 'signup') await store.signUp(email, password);
      else await store.signIn(email, password);
      navigate(destination, { replace: true });
    } catch (caught) {
      setError(authErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  function switchMode(): void {
    setMode(mode === 'signin' ? 'signup' : 'signin');
    setShowPassword(false);
    setError(null);
  }

  return (
    <section className="card auth-card">
      <h2>{mode === 'signup' ? '가입' : '로그인'}</h2>
      <p className="muted">검사는 로그인 없이 쓸 수 있습니다. 기록을 남기려면 로그인하세요.</p>
      <form onSubmit={submit}>
        <label htmlFor="email">이메일</label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <label htmlFor="password">비밀번호</label>
        <input
          id="password"
          type={showPassword ? 'text' : 'password'}
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        <button
          type="button"
          className="link password-toggle"
          onClick={() => setShowPassword((visible) => !visible)}
          aria-pressed={showPassword}
        >
          {showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}
        </button>
        {error && (
          <p role="alert" className="warn">
            {error}
          </p>
        )}
        <button type="submit" className="primary" disabled={pending}>
          {pending ? (mode === 'signup' ? '가입 중…' : '로그인 중…') : mode === 'signup' ? '가입하기' : '로그인'}
        </button>
      </form>
      <button type="button" className="link" onClick={switchMode}>
        {mode === 'signin' ? '처음이신가요? 가입하기' : '이미 계정이 있나요? 로그인'}
      </button>
    </section>
  );
}
