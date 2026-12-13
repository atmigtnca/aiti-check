import { useEffect } from 'react';
import type { AnalysisStore } from './analysisStore';
import { saveDraftNow, saveDraftOnExit } from './draftAutosave';

export const DRAFT_SAVE_DELAY_MS = 400;

export function useDraftAutosave(store: AnalysisStore): void {
  useEffect(() => {
    let timer: number | undefined;
    const persist = () => saveDraftNow(store, window.localStorage);
    const unsubscribe = store.subscribe(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(persist, DRAFT_SAVE_DELAY_MS);
    });
    const stopExitSave = saveDraftOnExit(store, window.localStorage, window, document, () => document.visibilityState === 'hidden');
    return () => {
      unsubscribe();
      window.clearTimeout(timer);
      stopExitSave();
      persist();
    };
  }, [store]);
}
