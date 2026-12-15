import { describe, expect, it } from 'vitest';
import { CommandHistory, RestoreAllIgnoresCommand, ToggleIgnoreCommand, type Command } from '../../src/state/commands';
import { AnalysisStore } from '../../src/state/analysisStore';

describe('Command 실행과 되돌리기', () => {
  it('execute와 undo가 상태를 되돌린다', () => {
    const store = new AnalysisStore({ ignored: new Set(['A-2:0:2']) });
    const history = store.history;
    history.run(new ToggleIgnoreCommand(store, 'A-2:0:2'));
    expect(store.getState().ignored.has('A-2:0:2')).toBe(false);
    expect(store.getState().canUndo).toBe(true);
    history.undo();
    expect(store.getState().ignored.has('A-2:0:2')).toBe(true);
    expect(store.getState().canUndo).toBe(false);
  });

  it('모두 되살리기 명령도 실행 전 무시 집합으로 되돌린다', () => {
    const store = new AnalysisStore({ ignored: new Set(['A-2:0:2', 'A-3:4:6']) });
    const history = new CommandHistory();
    history.run(new RestoreAllIgnoresCommand(store));
    expect(store.getState().ignored.size).toBe(0);
    history.undo();
    expect([...store.getState().ignored]).toEqual(['A-2:0:2', 'A-3:4:6']);
  });

  it('실패한 명령은 기록에 남지 않는다', () => {
    class FailingCommand implements Command {
      execute(): void {
        throw new Error('명령 실패');
      }
      undo(): void {}
    }
    const history = new CommandHistory();
    expect(() => history.run(new FailingCommand())).toThrow('명령 실패');
    expect(history.canUndo()).toBe(false);
    expect(() => history.undo()).not.toThrow();
  });
});
