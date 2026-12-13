import type { AnalysisStore } from './analysisStore';
import { type DraftStorage, writeDraft } from './draftStorage';

export interface LifecycleTarget {
  addEventListener(type: string, listener: () => void): void;
  removeEventListener(type: string, listener: () => void): void;
}

let exitSaveSuppressed = false;

export function suppressDraftExitSave(): void {
  exitSaveSuppressed = true;
}

export function allowDraftExitSave(): void {
  exitSaveSuppressed = false;
}

export function saveDraftNow(store: Pick<AnalysisStore, 'getState'>, storage: DraftStorage): boolean {
  const state = store.getState();
  const ignored = state.ignoredSourceText === state.text ? [...state.ignored] : [];
  return writeDraft(storage, {
    text: state.text,
    genre: state.genre,
    revised: state.revised,
    ignored,
    target: state.target,
    intensity: state.intensity,
  });
}

export function saveDraftOnExit(
  store: Pick<AnalysisStore, 'getState'>,
  storage: DraftStorage,
  windowTarget: LifecycleTarget,
  documentTarget: LifecycleTarget,
  isHidden: () => boolean,
): () => void {
  const persist = () => {
    if (!exitSaveSuppressed) saveDraftNow(store, storage);
  };
  const persistWhenHidden = () => {
    if (isHidden()) persist();
  };
  windowTarget.addEventListener('pagehide', persist);
  documentTarget.addEventListener('visibilitychange', persistWhenHidden);
  return () => {
    windowTarget.removeEventListener('pagehide', persist);
    documentTarget.removeEventListener('visibilitychange', persistWhenHidden);
  };
}
