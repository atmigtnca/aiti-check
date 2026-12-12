import { createContext, useContext, useSyncExternalStore } from 'react';
import { AnalysisStore } from './analysisStore';

export const StoreContext = createContext<AnalysisStore | null>(null);

export function useStore(): AnalysisStore {
  const store = useContext(StoreContext);
  if (!store) throw new Error('StoreContext가 없습니다.');
  return store;
}

export function useAnalysisState() {
  const store = useStore();
  return useSyncExternalStore(store.subscribe, store.getState);
}
