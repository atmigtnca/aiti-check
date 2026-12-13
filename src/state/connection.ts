export type Connection = 'online' | 'offline';

export interface ConnectionSource {
  addEventListener(type: 'online' | 'offline', listener: () => void): void;
  removeEventListener(type: 'online' | 'offline', listener: () => void): void;
}

export function watchConnection(source: ConnectionSource, onChange: () => void): () => void {
  const stop = () => {
    try {
      source.removeEventListener('online', onChange);
    } catch {
    }
    try {
      source.removeEventListener('offline', onChange);
    } catch {
    }
  };
  if (typeof source?.addEventListener !== 'function' || typeof onChange !== 'function') return () => undefined;
  try {
    source.addEventListener('online', onChange);
    source.addEventListener('offline', onChange);
  } catch {
    stop();
    return () => undefined;
  }
  return stop;
}
