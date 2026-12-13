import { describe, expect, it } from 'vitest';
import { AnalysisStore, loadEngine, loadEngineCompare, preloadEngine } from '../src/state/analysisStore';

const flushLoads = async (): Promise<void> => {
  await loadEngine();
  await loadEngineCompare();
};

describe('검사 엔진 동적 불러오기', () => {
  it('아직 불러오지 않은 상태에서 검사하면 불러온 뒤 결과를 세팅한다', async () => {
    const store = new AnalysisStore({ text: '결론적으로 좋다.' });
    store.check();
    await flushLoads();
    expect(store.getState().result?.spans.some((s) => s.ruleId === 'D-1')).toBe(true);
    expect(store.getState().resultSourceText).toBe('결론적으로 좋다.');
    expect(store.getState().stale).toBe(false);
  });

  it('불러오는 동안 글을 바꾸면 바꾼 글에 낡음 표시가 남는다', async () => {
    const store = new AnalysisStore({ text: '결론적으로 좋다.' });
    store.check();
    store.setText('바꾼 글입니다.');
    await flushLoads();
    const state = store.getState();
    expect(state.text).toBe('바꾼 글입니다.');
    expect(state.resultSourceText).toBe('결론적으로 좋다.');
    expect(state.stale).toBe(true);
  });

  it('고친 글 비교도 불러온 뒤 결과를 세팅한다', async () => {
    const store = new AnalysisStore({ text: '결론적으로 좋다. 이는 매우 중요하다.', revised: '좋다. 중요하다.' });
    store.compareRevised();
    await flushLoads();
    expect(store.getState().comparison).not.toBeNull();
    expect(store.getState().comparison?.before).toBeTruthy();
  });

  it('엔진을 두 번 불러도 같은 모듈을 돌려준다', async () => {
    preloadEngine();
    const first = await loadEngine();
    const second = await loadEngine();
    expect(second).toBe(first);
    expect(typeof first.analyze).toBe('function');
    const compareFirst = await loadEngineCompare();
    const compareSecond = await loadEngineCompare();
    expect(compareSecond).toBe(compareFirst);
    expect(typeof compareFirst.compare).toBe('function');
  });
});
