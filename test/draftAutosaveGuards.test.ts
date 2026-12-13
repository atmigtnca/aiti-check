import { describe, expect, it } from 'vitest';
import { AnalysisStore } from '../src/state/analysisStore';
import { allowDraftExitSave, saveDraftNow, saveDraftOnExit } from '../src/state/draftAutosave';
import { type DraftStorage, DRAFT_STORAGE_KEY } from '../src/state/draftStorage';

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
    const listeners = this.listeners.get(type) ?? new Set<() => void>();
    listeners.add(listener);
    this.listeners.set(type, listeners);
  }
  removeEventListener(type: string, listener: () => void): void {
    this.listeners.get(type)?.delete(listener);
  }
  dispatch(type: string): void {
    for (const listener of [...(this.listeners.get(type) ?? [])]) listener();
  }
}

const OPEN_STORE = () => new AnalysisStore({ text: '닫기 직전에 쓴 글입니다.', genre: '보고서', revised: '고친 글입니다.' });

describe('초안 종료 저장의 안전장치', () => {
  it('저장 도구가 깨져도 지금 저장은 거짓을 돌려주고 던지지 않는다', () => {
    const storage = new MemoryStorage();
    expect(saveDraftNow(null as unknown as AnalysisStore, storage)).toBe(false);
    expect(saveDraftNow({ getState: () => null } as unknown as AnalysisStore, storage)).toBe(false);
    expect(storage.raw()).toBeNull();
  });

  it('무시 목록이 깨진 상태도 지금 저장을 거짓으로 바꾼다', () => {
    const storage = new MemoryStorage();
    const broken = {
      getState: () => ({
        text: '글입니다',
        genre: '일반',
        revised: '',
        ignored: null,
        ignoredSourceText: '글입니다',
        target: 'ChatGPT',
        intensity: '보통',
      }),
    };
    expect(saveDraftNow(broken as unknown as AnalysisStore, storage)).toBe(false);
    expect(storage.raw()).toBeNull();
  });

  it('종료 저장 대상이 깨져도 등록과 해지가 던지지 않고 다른 대상은 저장한다', () => {
    allowDraftExitSave();
    const storage = new MemoryStorage();
    const documentTarget = new FakeTarget();
    const stop = saveDraftOnExit(
      OPEN_STORE(),
      storage,
      null as unknown as Window,
      documentTarget,
      () => true,
    );
    documentTarget.dispatch('visibilitychange');
    expect(storage.raw()).not.toBeNull();
    expect(() => stop()).not.toThrow();
  });

  it('숨김 판정이 던져도 이벤트 처리기는 던지지 않고 pagehide는 저장한다', () => {
    allowDraftExitSave();
    const storage = new MemoryStorage();
    const windowTarget = new FakeTarget();
    const documentTarget = new FakeTarget();
    saveDraftOnExit(OPEN_STORE(), storage, windowTarget, documentTarget, () => {
      throw new Error('판정 실패');
    });
    expect(() => documentTarget.dispatch('visibilitychange')).not.toThrow();
    expect(storage.raw()).toBeNull();
    windowTarget.dispatch('pagehide');
    expect(storage.raw()).not.toBeNull();
  });
});
