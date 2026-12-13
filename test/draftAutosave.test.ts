import { describe, expect, it } from 'vitest';
import { AnalysisStore } from '../src/state/analysisStore';
import { allowDraftExitSave, saveDraftNow, saveDraftOnExit, suppressDraftExitSave } from '../src/state/draftAutosave';
import { type DraftStorage, DRAFT_STORAGE_KEY, readDraft } from '../src/state/draftStorage';

class MemoryStorage implements DraftStorage {
  private readonly values = new Map<string, string>();
  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
  removeItem(key: string): void {
    this.values.delete(key);
  }
  raw(): string | null {
    return this.getItem(DRAFT_STORAGE_KEY);
  }
}

class FakeTarget {
  private readonly listeners = new Map<string, Set<() => void>>();
  addEventListener(type: string, listener: () => void): void {
    const set = this.listeners.get(type) ?? new Set();
    set.add(listener);
    this.listeners.set(type, set);
  }
  removeEventListener(type: string, listener: () => void): void {
    this.listeners.get(type)?.delete(listener);
  }
  dispatch(type: string): void {
    for (const listener of [...(this.listeners.get(type) ?? [])]) listener();
  }
  count(type: string): number {
    return this.listeners.get(type)?.size ?? 0;
  }
}

const OPEN_STORE = () => new AnalysisStore({ text: '닫기 직전에 쓴 글입니다.', genre: '보고서', revised: '고친 글입니다.' });

describe('탭을 떠날 때 초안 저장', () => {
  it('pagehide가 오면 기다리지 않고 초안을 바로 쓴다', () => {
    const store = OPEN_STORE();
    const storage = new MemoryStorage();
    const windowTarget = new FakeTarget();
    const documentTarget = new FakeTarget();
    saveDraftOnExit(store, storage, windowTarget, documentTarget, () => false);
    windowTarget.dispatch('pagehide');
    expect(readDraft(storage)).toMatchObject({ text: '닫기 직전에 쓴 글입니다.', genre: '보고서', revised: '고친 글입니다.' });
  });

  it('탭이 숨겨질 때만 저장하고 다시 보일 때는 쓰지 않는다', () => {
    const store = OPEN_STORE();
    const storage = new MemoryStorage();
    const windowTarget = new FakeTarget();
    const documentTarget = new FakeTarget();
    let hidden = false;
    saveDraftOnExit(store, storage, windowTarget, documentTarget, () => hidden);
    documentTarget.dispatch('visibilitychange');
    expect(storage.raw()).toBeNull();
    hidden = true;
    documentTarget.dispatch('visibilitychange');
    expect(readDraft(storage)?.text).toBe('닫기 직전에 쓴 글입니다.');
  });

  it('초안을 지운 뒤에는 탭을 떠나도 지운 초안을 다시 쓰지 않는다', () => {
    const store = OPEN_STORE();
    const storage = new MemoryStorage();
    const windowTarget = new FakeTarget();
    const documentTarget = new FakeTarget();
    saveDraftOnExit(store, storage, windowTarget, documentTarget, () => true);
    suppressDraftExitSave();
    try {
      windowTarget.dispatch('pagehide');
      documentTarget.dispatch('visibilitychange');
      expect(storage.raw()).toBeNull();
    } finally {
      allowDraftExitSave();
    }
    windowTarget.dispatch('pagehide');
    expect(readDraft(storage)?.text).toBe('닫기 직전에 쓴 글입니다.');
  });

  it('정리한 뒤에는 이벤트가 와도 저장하지 않는다', () => {
    const store = OPEN_STORE();
    const storage = new MemoryStorage();
    const windowTarget = new FakeTarget();
    const documentTarget = new FakeTarget();
    const stop = saveDraftOnExit(store, storage, windowTarget, documentTarget, () => true);
    stop();
    windowTarget.dispatch('pagehide');
    documentTarget.dispatch('visibilitychange');
    expect(storage.raw()).toBeNull();
    expect(windowTarget.count('pagehide')).toBe(0);
    expect(documentTarget.count('visibilitychange')).toBe(0);
  });

  it('글을 고친 뒤에는 예전 글에 맞춘 무시 목록을 초안에 남기지 않는다', () => {
    const store = new AnalysisStore({
      text: '원래 글입니다.',
      ignored: new Set(['A-3:0:2']),
      ignoredSourceText: '원래 글입니다.',
    });
    const storage = new MemoryStorage();
    const windowTarget = new FakeTarget();
    saveDraftOnExit(store, storage, windowTarget, new FakeTarget(), () => false);
    windowTarget.dispatch('pagehide');
    expect(readDraft(storage)?.ignored).toEqual(['A-3:0:2']);
    store.setText('글을 새로 고쳤습니다.');
    windowTarget.dispatch('pagehide');
    expect(readDraft(storage)?.ignored).toBeUndefined();
  });

  it('지금 저장이 성공하면 참을 저장 공간이 거절하면 거짓을 돌려준다', () => {
    const store = OPEN_STORE();
    const storage = new MemoryStorage();
    expect(saveDraftNow(store, storage)).toBe(true);
    storage.setItem = () => {
      throw new Error('저장 공간이 가득 찼습니다.');
    };
    expect(saveDraftNow(store, storage)).toBe(false);
  });

  it('저장 공간이 거절해도 pagehide는 던지지 않는다', () => {
    const store = OPEN_STORE();
    const storage = new MemoryStorage();
    storage.setItem = () => {
      throw new Error('저장 공간이 가득 찼습니다.');
    };
    const windowTarget = new FakeTarget();
    saveDraftOnExit(store, storage, windowTarget, new FakeTarget(), () => false);
    expect(() => windowTarget.dispatch('pagehide')).not.toThrow();
  });
});
