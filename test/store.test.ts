import { describe, expect, it } from 'vitest';
import { AnalysisStore } from '../src/state/analysisStore';
import { ToggleIgnoreCommand } from '../src/state/commands';
import { spanKey } from '../src/prompt/promptBuilder';

describe('AnalysisStore', () => {
  it('구독자에게 상태 변경을 알리고 구독 해제 뒤에는 알리지 않는다', () => {
    const store = new AnalysisStore();
    const seen: string[] = [];
    const off = store.subscribe((s) => seen.push(s.text));
    store.setText('결론적으로 좋다.');
    store.check();
    expect(seen).toEqual(['결론적으로 좋다.', '결론적으로 좋다.']);
    expect(store.getState().result?.spans.some((s) => s.ruleId === 'D-1')).toBe(true);
    off();
    store.setText('x');
    expect(seen).toHaveLength(2);
  });

  it('무시 명령은 되돌릴 수 있다', () => {
    const store = new AnalysisStore({ text: '결론적으로 좋다.' });
    store.check();
    const key = spanKey(store.getState().result!.spans[0]);
    store.history.run(new ToggleIgnoreCommand(store, key));
    expect(store.getState().ignored.has(key)).toBe(true);
    expect(store.getState().canUndo).toBe(true);
    store.history.undo();
    expect(store.getState().ignored.has(key)).toBe(false);
  });

  it('고친 글을 비교한다', () => {
    const store = new AnalysisStore({ text: '결론적으로 좋다.' });
    store.setRevised('좋다.');
    store.compareRevised();
    expect(store.getState().comparison?.improved).toBe(true);
  });
});
