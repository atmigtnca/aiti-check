import { beforeAll, describe, expect, it } from 'vitest';
import { AnalysisStore, loadEngine, loadEngineCompare } from '../src/state/analysisStore';
import { RestoreAllIgnoresCommand, ToggleIgnoreCommand } from '../src/state/commands';
import { spanKey } from '../src/prompt/promptBuilder';
import { customRules } from '../src/engine/rules/customRule';

beforeAll(async () => {
  await loadEngine();
  await loadEngineCompare();
});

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

  it('모두 되살리기도 되돌리기로 무시를 그대로 되돌린다', () => {
    const store = new AnalysisStore({ text: '결론적으로 좋다. 설계에 있어서 핵심이다.' });
    store.check();
    const [first, second] = store.getState().result!.spans.map(spanKey);
    store.history.run(new ToggleIgnoreCommand(store, first));
    store.history.run(new ToggleIgnoreCommand(store, second));
    store.history.run(new RestoreAllIgnoresCommand(store));
    expect(store.getState().ignored.size).toBe(0);
    store.history.undo();
    expect([...store.getState().ignored]).toEqual([first, second]);
  });

  it('되살릴 무시가 없을 때 모두 되살리기는 되돌려도 빈 집합 그대로다', () => {
    const store = new AnalysisStore({ text: '결론적으로 좋다.' });
    store.check();
    store.history.run(new RestoreAllIgnoresCommand(store));
    store.history.undo();
    expect(store.getState().ignored.size).toBe(0);
  });

  it('무시한 지적은 같은 글을 다시 검사해도 남는다', () => {
    const store = new AnalysisStore({ text: '결론적으로 좋다.' });
    store.check();
    const key = spanKey(store.getState().result!.spans[0]);
    store.setIgnored(new Set([key]));
    store.check();
    expect(store.getState().ignored.has(key)).toBe(true);
    expect(store.getState().ignoredSourceText).toBe('결론적으로 좋다.');
  });

  it('무시한 문장을 그대로 두고 다른 문장을 고치면 무시는 남는다', () => {
    const store = new AnalysisStore({ text: '결론적으로 좋다. 결과적으로 나쁘다.' });
    store.check();
    const keptKey = spanKey(store.getState().result!.spans[0]);
    store.setIgnored(new Set([keptKey]));
    store.setText('결론적으로 좋다. 결과적으로 아주 나쁘다.');
    store.check();
    expect([...store.getState().ignored]).toEqual([keptKey]);
    expect(store.getState().ignoredSourceText).toBe('결론적으로 좋다. 결과적으로 아주 나쁘다.');
  });

  it('같은 표현이 다른 문장에 있어도 무시한 문장만 남는다', () => {
    const store = new AnalysisStore({ text: '결론적으로 좋다. 결론적으로 나쁘다.' });
    store.check();
    const keptKey = spanKey(store.getState().result!.spans[0]);
    store.setIgnored(new Set([keptKey]));
    store.setText('결론적으로 좋다. 결론적으로 아주 나쁘다.');
    store.check();
    expect([...store.getState().ignored]).toEqual([keptKey]);
  });

  it('무시한 문장 자체를 고치면 무시는 사라진다', () => {
    const store = new AnalysisStore({ text: '결론적으로 좋다. 결과적으로 나쁘다.' });
    store.check();
    store.setIgnored(new Set([spanKey(store.getState().result!.spans[0])]));
    store.setText('결론적으로 좋은 글이다. 결과적으로 나쁘다.');
    store.check();
    expect(store.getState().ignored.size).toBe(0);
    expect(store.getState().ignoredSourceText).toBeNull();
  });

  it('초안에서 복원한 무시는 첫 검사에도 남는다', () => {
    const first = new AnalysisStore({ text: '결론적으로 좋다.' });
    first.check();
    const key = spanKey(first.getState().result!.spans[0]);
    const restored = new AnalysisStore({
      text: '결론적으로 좋다.',
      ignored: new Set([key]),
      ignoredSourceText: '결론적으로 좋다.',
    });
    restored.check();
    expect(restored.getState().ignored.has(key)).toBe(true);
  });

  it('고친 글을 비교한다', () => {
    const store = new AnalysisStore({ text: '결론적으로 좋다.' });
    store.setRevised('좋다.');
    store.compareRevised();
    expect(store.getState().comparison?.improved).toBe(true);
  });

  it('검사한 뒤 원문이 바뀌면 결과를 낡음으로 표시하고, 같아지면 되돌린다', () => {
    const store = new AnalysisStore();
    store.setText('결론적으로 좋다.');
    store.check();
    expect(store.getState().stale).toBe(false);
    expect(store.getState().resultSourceText).toBe('결론적으로 좋다.');

    store.setText('결론적으로 좋다. 문장을 더했다.');
    expect(store.getState().stale).toBe(true);

    store.setText('결론적으로 좋다.');
    expect(store.getState().stale).toBe(false);
  });

  it('원문이 바뀌면 이전 비교 결과를 버린다', () => {
    const store = new AnalysisStore({ text: '결론적으로 좋다.' });
    store.setRevised('좋다.');
    store.compareRevised();
    expect(store.getState().comparison).not.toBeNull();
    store.setText('결론적으로 좋다. 더.');
    expect(store.getState().comparison).toBeNull();
  });

  it('고친 글이 바뀌면 이전 비교 결과를 버린다', () => {
    const store = new AnalysisStore({ text: '결론적으로 좋다.' });
    store.setRevised('좋다.');
    store.compareRevised();
    expect(store.getState().comparison).not.toBeNull();
    store.setRevised('아주 좋다.');
    expect(store.getState().comparison).toBeNull();
  });

  it('recheck는 글과 장르를 한 번에 바꾸고 바로 검사한다', () => {
    const store = new AnalysisStore({ text: '옛 글', genre: '일반' });
    store.recheck('AI에 의해 생성됐다.', '논문');
    const state = store.getState();
    expect(state.text).toBe('AI에 의해 생성됐다.');
    expect(state.genre).toBe('논문');
    expect(state.result?.genre).toBe('논문');
    expect(state.stale).toBe(false);
    expect(state.result?.spans.some((s) => s.ruleId === 'A-9')).toBe(false);
  });


  it('새로 시작은 글·결과·고친 글·되돌리기를 모두 비운다', () => {
    const store = new AnalysisStore({ text: '결론적으로 좋다.', revised: '좋다.', restoredDraft: true });
    store.check();
    store.compareRevised();
    store.clearAll();
    const state = store.getState();
    expect(state.text).toBe('');
    expect(state.revised).toBe('');
    expect(state.result).toBeNull();
    expect(state.comparison).toBeNull();
    expect(state.restoredDraft).toBe(false);
    expect(state.canUndo).toBe(false);
  });

  it('다시 검사하면 복원 안내를 닫는다', () => {
    const store = new AnalysisStore({ text: '결론적으로 좋다.', restoredDraft: true });
    store.check();
    expect(store.getState().restoredDraft).toBe(false);
    expect(store.getState().result).not.toBeNull();
  });

  it('편집 중인 글을 두고 규칙이 바뀌면 글을 버리지 않고 지금 글로 다시 검사한다', () => {
    const store = new AnalysisStore({ text: '결론적으로 좋다.' });
    store.check();
    store.setIgnored(new Set([spanKey(store.getState().result!.spans[0])]));
    store.setText('결론적으로 좋다. 아주 나쁘다.');
    expect(store.getState().stale).toBe(true);
    store.setRules(customRules([{ id: 'probe', name: '시험 규칙', pattern: '아주', prescription: '지시', genre: '전체' }]));
    const state = store.getState();
    expect(state.text).toBe('결론적으로 좋다. 아주 나쁘다.');
    expect(state.stale).toBe(false);
    expect(state.result!.spans.some((span) => span.ruleId === 'U-probe')).toBe(true);
    expect(state.ignored.has(spanKey(state.result!.spans.find((span) => span.text === '결론적으로')!))).toBe(true);
  });

  it('낡은 결과에서 되돌린 무시는 고친 글의 같은 문장으로 옮겨 다시 검사에도 남는다', () => {
    const store = new AnalysisStore({ text: '결과적으로 나쁘다. 결론적으로 좋다.' });
    store.check();
    const target = store.getState().result!.spans.find((span) => span.text === '결론적으로')!;
    store.history.run(new ToggleIgnoreCommand(store, spanKey(target)));
    store.history.run(new RestoreAllIgnoresCommand(store));
    store.setText('결론적으로 먼저 온다. 결과적으로 나쁘다. 결론적으로 좋다.');
    store.history.undo();
    expect(store.getState().ignoredSourceText).toBe('결과적으로 나쁘다. 결론적으로 좋다.');
    store.check();
    const carried = store.getState().result!.spans.find((span) => span.text === '결론적으로' && span.start > 10)!;
    expect(store.getState().ignored.has(spanKey(carried))).toBe(true);
    const first = store.getState().result!.spans.find((span) => span.start === 0)!;
    expect(store.getState().ignored.has(spanKey(first))).toBe(false);
  });
});
