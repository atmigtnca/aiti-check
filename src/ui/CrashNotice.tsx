import { useEffect, useState } from 'react';
import './crash.css';

export function CrashNotice() {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const fail = () => setFailed(true);
    window.addEventListener('error', fail);
    window.addEventListener('unhandledrejection', fail);
    return () => {
      window.removeEventListener('error', fail);
      window.removeEventListener('unhandledrejection', fail);
    };
  }, []);

  if (!failed) return null;
  return (
    <div className="crash-band" role="alert" data-testid="crash-notice">
      <p>예상하지 못한 오류가 났습니다. 쓰던 글은 이 화면에 남아 있습니다. 다시 불러오면 이어 갈 수 있습니다.</p>
      <div className="crash-band-actions">
        <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
          다시 불러오기
        </button>
        <button type="button" className="btn btn--secondary" onClick={() => setFailed(false)}>
          닫기
        </button>
      </div>
    </div>
  );
}
