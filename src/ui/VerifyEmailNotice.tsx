import { useEffect, useState } from 'react';
import { MailCheckIcon, RefreshIcon } from './icons';
import { useAuthState, useAuthStore } from '../auth/useAuth';
import { remainingSeconds, resendLabel } from '../auth/verificationCooldown';
import { authErrorMessage } from '../firebase/errors';

type Notice = { readonly tone: 'good' | 'warn'; readonly text: string };

export function VerifyEmailNotice() {
  const { status, user } = useAuthState();
  const store = useAuthStore();
  const [pending, setPending] = useState<'send' | 'check' | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [sentAt, setSentAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const remaining = remainingSeconds(sentAt, now);
  const cooling = remaining > 0;

  useEffect(() => {
    if (!cooling) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [cooling]);

  if (status !== 'signedIn' || !user || user.emailVerified) return null;

  const send = async (): Promise<void> => {
    if (pending !== null || cooling) return;
    setPending('send');
    setNotice(null);
    try {
      await store.sendVerificationEmail();
      const sent = Date.now();
      setSentAt(sent);
      setNow(sent);
      setNotice({ tone: 'good', text: '인증 메일을 보냈습니다. 받은 편지함에서 링크를 눌러 주세요.' });
    } catch (caught) {
      setNotice({ tone: 'warn', text: authErrorMessage(caught) });
    } finally {
      setPending(null);
    }
  };

  const check = async (): Promise<void> => {
    if (pending !== null) return;
    setPending('check');
    setNotice(null);
    try {
      const refreshed = await store.refreshVerification();
      if (!refreshed.emailVerified) {
        setNotice({ tone: 'warn', text: '아직 인증되지 않았습니다. 메일의 링크를 누른 뒤 다시 확인해 주세요.' });
      }
    } catch (caught) {
      setNotice({ tone: 'warn', text: authErrorMessage(caught) });
    } finally {
      setPending(null);
    }
  };

  return (
    <section className="panel verify-notice" aria-label="인증 안내">
      <div>
        <h2>이메일 인증을 마쳐 주세요</h2>
        <p className="muted">
          <strong>{user.email}</strong>로 인증 메일을 보내 드립니다. 메일의 링크를 누른 뒤 "인증 확인"을 누르면 알림이 사라집니다.
        </p>
      </div>
      <div className="row">
        <button type="button" className="btn btn--primary" onClick={() => void send()} disabled={pending !== null || cooling}>
          <MailCheckIcon size={16} />
          {resendLabel(remaining, pending === 'send')}
        </button>
        <button type="button" className="btn btn--secondary" onClick={() => void check()} disabled={pending !== null}>
          <RefreshIcon size={16} />
          {pending === 'check' ? '확인 중…' : '인증 확인'}
        </button>
      </div>
      {cooling && (
        <p className="muted">메일의 링크를 누른 뒤 "인증 확인"을 눌러 주세요. 메일이 보이지 않으면 스팸함도 확인해 주세요.</p>
      )}
      {notice && (
        <p role={notice.tone === 'warn' ? 'alert' : 'status'} className={notice.tone}>
          {notice.text}
        </p>
      )}
    </section>
  );
}
