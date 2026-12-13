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
  try {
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
  } catch {
    return false;
  }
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
    let hidden = false;
    try {
      hidden = typeof isHidden === 'function' && isHidden();
    } catch {
      hidden = false;
    }
    if (hidden) persist();
  };
  listen(windowTarget, 'pagehide', persist);
  listen(documentTarget, 'visibilitychange', persistWhenHidden);
  return () => {
    unlisten(windowTarget, 'pagehide', persist);
    unlisten(documentTarget, 'visibilitychange', persistWhenHidden);
  };
}

function listen(target: LifecycleTarget, type: string, listener: () => void): void {
  try {
    target.addEventListener(type, listener);
  } catch {
  }
}

function unlisten(target: LifecycleTarget, type: string, listener: () => void): void {
  try {
    target.removeEventListener(type, listener);
  } catch {
  }
}
