import { type FormEvent, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { EyeIcon, EyeOffIcon } from './icons';
import { normalizeEmail } from '../auth/emailAddress';
import { errorAction, passwordBlocksSubmit, passwordRuleNote, type LoginMode } from '../auth/loginForm';
import { useAuthStore } from '../auth/useAuth';
import { authErrorMessage, translateAuthError } from '../firebase/errors';
import { useDocumentTitle } from './documentTitle';

type Mode = LoginMode;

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
  const passwordInput = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failed, setFailed] = useState<unknown>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  useDocumentTitle(HEADINGS[mode]);

  const state = location.state as LoginLocationState | null;
  const destination = state?.from?.pathname ?? '/';
  const notice = state?.notice ?? null;
  const rule = passwordRuleNote(mode, password);
  const blocked = passwordBlocksSubmit(mode, password);
  const next = failed === null ? null : errorAction(failed);

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (pending || blocked) return;
    const address = normalizeEmail(email);
    if (address === '') {
      setError(translateAuthError('auth/missing-email'));
      setFailed(null);
      return;
    }
    setPending(true);
    setError(null);
    setFailed(null);
    try {
      if (mode === 'reset') {
        await store.sendPasswordReset(address);
        setSentTo(address);
        return;
      }
      if (mode === 'signup') await store.signUp(address, password);
      else await store.signIn(address, password);
      navigate(destination, { replace: true });
    } catch (caught) {
      setError(authErrorMessage(caught));
      setFailed(caught);
      if (mode === 'reset') return;
      setPassword('');
      if (mode === 'signin') passwordInput.current?.focus();
    } finally {
      setPending(false);
    }
  }

  function switchMode(nextMode: Mode): void {
    setMode(nextMode);
    setShowPassword(false);
    setPassword('');
    setError(null);
    setFailed(null);
    setSentTo(null);
  }

  return (
    <section className="panel auth-card">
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
              ref={passwordInput}
              type={showPassword ? 'text' : 'password'}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-describedby={rule === null ? undefined : 'password-rule'}
              required
            />
            {rule !== null && (
              <p id="password-rule" className={blocked ? 'warn' : 'muted'} aria-live="polite">
                {rule}
              </p>
            )}
            <button
              type="button"
              className="btn btn--ghost btn--sm password-toggle"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOffIcon size={15} /> : <EyeIcon size={15} />}
              {showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}
            </button>
          </>
        )}
        {error && (
          <p role="alert" className="warn">
            {error}
          </p>
        )}
        {next !== null && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => switchMode(next.mode)}>
            {next.label}
          </button>
        )}
        {sentTo !== null && (
          <div role="status" className="reset-sent">
            <p>
              <strong>{sentTo}</strong>로 재설정 메일을 보냈습니다. 메일에 있는 링크를 눌러 새 비밀번호를 정하세요.
            </p>
            <p className="muted">메일이 보이지 않으면 스팸함을 확인하고, 몇 분 뒤에도 없으면 다시 요청해 주세요.</p>
          </div>
        )}
        <button type="submit" className="btn btn--primary" disabled={pending || blocked}>
          {pending ? PENDING[mode] : sentTo === null ? SUBMITS[mode] : '다시 보내기'}
        </button>
      </form>
      {mode === 'signin' && (
        <button type="button" className="btn btn--ghost btn--sm auth-switch" onClick={() => switchMode('reset')}>
          비밀번호를 잊으셨나요?
        </button>
      )}
      {mode !== 'signin' && (
        <button type="button" className="btn btn--ghost btn--sm auth-switch" onClick={() => switchMode('signin')}>
          로그인으로 돌아가기
        </button>
      )}
      {mode !== 'reset' && (
        <button
          type="button"
          className="btn btn--ghost btn--sm auth-switch"
          onClick={() => switchMode(mode === 'signin' ? 'signup' : 'signin')}
        >
          {mode === 'signin' ? '처음이신가요? 가입하기' : '이미 계정이 있나요? 로그인'}
        </button>
      )}
    </section>
  );
}
