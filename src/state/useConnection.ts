import { useSyncExternalStore } from 'react';
import { type Connection, watchConnection } from './connection';

const readConnection = (): Connection => (navigator.onLine ? 'online' : 'offline');
const watchBrowser = (onChange: () => void): (() => void) => watchConnection(window, onChange);

export function useConnection(): Connection {
  return useSyncExternalStore(watchBrowser, readConnection);
}
