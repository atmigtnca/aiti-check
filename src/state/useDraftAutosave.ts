import { useEffect } from 'react';
import type { AnalysisStore } from './analysisStore';
import { writeDraft } from './draftStorage';

export const DRAFT_SAVE_DELAY_MS = 400;

export function useDraftAutosave(store: AnalysisStore): void {
  useEffect(() => {
    let timer: number | undefined;
    const persist = () => {
      const state = store.getState();
      const ignored = state.ignoredSourceText === state.text ? [...state.ignored] : [];
      writeDraft(window.localStorage, {
        text: state.text,
        genre: state.genre,
        revised: state.revised,
        ignored,
        target: state.target,
        intensity: state.intensity,
      });
    };
    const unsubscribe = store.subscribe(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(persist, DRAFT_SAVE_DELAY_MS);
    });
    return () => {
      unsubscribe();
      window.clearTimeout(timer);
      persist();
    };
  }, [store]);
}
