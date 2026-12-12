import { type FormEvent, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../auth/useAuth';
import { authErrorMessage } from '../firebase/errors';
import { useDocumentTitle } from './documentTitle';

type Mode = 'signin' | 'signup' | 'reset';

interface LoginLocationState {
  readonly from?: { readonly pathname?: string };
  readonly notice?: string;
}

const HEADINGS: Readonly<Record<Mode, string>> = {
  signin: '로그인',
  signup: '가입',
  reset: '비밀번호 재설정',
};

const SUBMITS: Readonly<Record<Mode, string>> = {
  signin: '로그인',
  signup: '가입하기',
  reset: '재설정 메일 받기',
};

const PENDING: Readonly<Record<Mode, string>> = {
  signin: '로그인 중…',
  signup: '가입 중…',
  reset: '보내는 중…',
};

export function LoginPage() {
  const store = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  useDocumentTitle(HEADINGS[mode]);

  const state = location.state as LoginLocationState | null;
  const destination = state?.from?.pathname ?? '/';
  const notice = state?.notice ?? null;

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      if (mode === 'reset') {
        await store.sendPasswordReset(email);
        setSentTo(email.trim());
        return;
      }
      if (mode === 'signup') await store.signUp(email, password);
      else await store.signIn(email, password);
      navigate(destination, { replace: true });
    } catch (caught) {
      setError(authErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  function switchMode(next: Mode): void {
    setMode(next);
    setShowPassword(false);
    setPassword('');
    setError(null);
    setSentTo(null);
  }

  return (
    <section className="card auth-card">
      <h2>{HEADINGS[mode]}</h2>
      {mode === 'reset' ? (
        <p className="muted">가입한 이메일을 적으면 새 비밀번호를 정할 수 있는 링크를 보내 드립니다.</p>
      ) : (
        <p className="muted">검사는 로그인 없이 쓸 수 있습니다. 기록을 남기려면 로그인하세요.</p>
      )}
      {notice && (
        <p role="status" className="muted">
          {notice}
        </p>
      )}
      <form onSubmit={submit}>
        <label htmlFor="email">이메일</label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setSentTo(null);
          }}
          required
        />
        {mode !== 'reset' && (
          <>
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
          </>
        )}
        {error && (
          <p role="alert" className="warn">
            {error}
          </p>
        )}
        {sentTo !== null && (
          <div role="status" className="reset-sent">
            <p>
              <strong>{sentTo}</strong>로 재설정 메일을 보냈습니다. 메일에 있는 링크를 눌러 새 비밀번호를 정하세요.
            </p>
            <p className="muted">메일이 보이지 않으면 스팸함을 확인하고, 몇 분 뒤에도 없으면 다시 요청해 주세요.</p>
          </div>
        )}
        <button type="submit" className="primary" disabled={pending}>
          {pending ? PENDING[mode] : sentTo === null ? SUBMITS[mode] : '다시 보내기'}
        </button>
      </form>
      {mode === 'signin' && (
        <button type="button" className="link" onClick={() => switchMode('reset')}>
          비밀번호를 잊으셨나요?
        </button>
      )}
      {mode !== 'signin' && (
        <button type="button" className="link" onClick={() => switchMode('signin')}>
          로그인으로 돌아가기
        </button>
      )}
      {mode !== 'reset' && (
        <button type="button" className="link" onClick={() => switchMode(mode === 'signin' ? 'signup' : 'signin')}>
          {mode === 'signin' ? '처음이신가요? 가입하기' : '이미 계정이 있나요? 로그인'}
        </button>
      )}
    </section>
  );
}
