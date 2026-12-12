import { useState } from 'react';
import { useAuthState, useAuthStore } from '../auth/useAuth';
import { authErrorMessage } from '../firebase/errors';

type Notice = { readonly tone: 'good' | 'warn'; readonly text: string };

export function VerifyEmailNotice() {
  const { status, user } = useAuthState();
  const store = useAuthStore();
  const [pending, setPending] = useState<'send' | 'check' | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  if (status !== 'signedIn' || !user || user.emailVerified) return null;

  const send = async (): Promise<void> => {
    if (pending !== null) return;
    setPending('send');
    setNotice(null);
    try {
      await store.sendVerificationEmail();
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
    <section className="card verify-notice" aria-labelledby="verify-heading">
      <div>
        <h2 id="verify-heading">이메일 인증을 마쳐 주세요</h2>
        <p className="muted">
          <strong>{user.email}</strong>로 인증 메일을 보내 드립니다. 메일의 링크를 누르면 알림이 사라집니다.
        </p>
      </div>
      <div className="row">
        <button type="button" className="primary" onClick={() => void send()} disabled={pending !== null}>
          {pending === 'send' ? '보내는 중…' : '인증 메일 받기'}
        </button>
        <button type="button" onClick={() => void check()} disabled={pending !== null}>
          {pending === 'check' ? '확인 중…' : '인증 확인'}
        </button>
      </div>
      {notice && (
        <p role={notice.tone === 'warn' ? 'alert' : 'status'} className={notice.tone}>
          {notice.text}
        </p>
      )}
    </section>
  );
}
