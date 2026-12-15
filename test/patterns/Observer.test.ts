import { describe, expect, it } from 'vitest';
import { AnalysisStore, type AnalysisState } from '../../src/state/analysisStore';

describe('Observer 상태 알림', () => {
  it('구독자 둘이 같은 변경을 받고 구독 해제 뒤에는 받지 않는다', () => {
    const store = new AnalysisStore();
    const first: string[] = [];
    const second: string[] = [];
    const offFirst = store.subscribe((state) => first.push(state.text));
    const offSecond = store.subscribe((state) => second.push(state.text));

    store.setText('첫 글');
    expect(first).toEqual(['첫 글']);
    expect(second).toEqual(['첫 글']);

    offFirst();
    store.setText('둘째 글');
    expect(first).toEqual(['첫 글']);
    expect(second).toEqual(['첫 글', '둘째 글']);

    offSecond();
    store.setText('셋째 글');
    expect(second).toEqual(['첫 글', '둘째 글']);
  });

  it('상태 변경은 구독자에게 같은 상태 객체로 전달된다', () => {
    const store = new AnalysisStore();
    const seen: AnalysisState[] = [];
    store.subscribe((state) => seen.push(state));
    store.setTarget('Claude');
    store.setIntensity('가볍게');
    expect(seen).toHaveLength(2);
    expect(seen[1].target).toBe('Claude');
    expect(seen[1].intensity).toBe('가볍게');
  });
});
