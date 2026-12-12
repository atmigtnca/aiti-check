export type Connection = 'online' | 'offline';

export interface ConnectionSource {
  addEventListener(type: 'online' | 'offline', listener: () => void): void;
  removeEventListener(type: 'online' | 'offline', listener: () => void): void;
}

export function watchConnection(source: ConnectionSource, onChange: () => void): () => void {
  source.addEventListener('online', onChange);
  source.addEventListener('offline', onChange);
  return () => {
    source.removeEventListener('online', onChange);
    source.removeEventListener('offline', onChange);
  };
}
