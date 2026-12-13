import { describe, expect, it } from 'vitest';
import { AnalysisStore, type AnalysisState } from '../src/state/analysisStore';

describe('분석 저장소 구독 안전장치', () => {
  it('구독자 하나가 던져도 다른 구독자에게 알리고 상태는 바뀐다', () => {
    const store = new AnalysisStore();
    const seen: string[] = [];
    store.subscribe(() => {
      throw new Error('구독자 실패');
    });
    store.subscribe((state) => seen.push(state.text));
    expect(() => store.setText('새 글입니다')).not.toThrow();
    expect(seen).toEqual(['새 글입니다']);
    expect(store.getState().text).toBe('새 글입니다');
  });

  it('함수가 아닌 구독자는 받지 않고 해지도 던지지 않는다', () => {
    const store = new AnalysisStore();
    const unsubscribe = store.subscribe(null as unknown as (state: AnalysisState) => void);
    expect(() => store.setText('글입니다')).not.toThrow();
    expect(() => unsubscribe()).not.toThrow();
    expect(store.getState().text).toBe('글입니다');
  });

  it('정상 구독자는 바꾼 상태를 그대로 받는다', () => {
    const store = new AnalysisStore();
    const seen: string[] = [];
    const unsubscribe = store.subscribe((state) => seen.push(state.text));
    store.setText('첫 글입니다');
    unsubscribe();
    store.setText('둘째 글입니다');
    expect(seen).toEqual(['첫 글입니다']);
  });
});
