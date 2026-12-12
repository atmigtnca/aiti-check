import { useSyncExternalStore } from 'react';
import { type Connection, watchConnection } from '../state/connection';
import './offline.css';

const readConnection = (): Connection => (navigator.onLine ? 'online' : 'offline');
const watchBrowser = (onChange: () => void): (() => void) => watchConnection(window, onChange);

export function OfflineNotice() {
  const connection = useSyncExternalStore(watchBrowser, readConnection);
  if (connection === 'online') return null;
  return (
    <div className="offline-band" role="status" data-testid="offline-notice">
      <p>
        인터넷 연결이 끊겼습니다. 쓰던 글은 이 화면에 남아 있습니다. 연결이 돌아오면 저장과 불러오기가 다시 됩니다.
      </p>
    </div>
  );
}
