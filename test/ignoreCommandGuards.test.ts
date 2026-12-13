import { describe, expect, it } from 'vitest';
import { CommandHistory, RestoreAllIgnoresCommand, ToggleIgnoreCommand } from '../src/state/commands';
import { carryIgnored } from '../src/state/ignoredCarryOver';

function fakeStore(ignored: Set<string>, fail = false) {
  return {
    ignored,
    getState() {
      return { ignored: this.ignored };
    },
    setIgnored(next: ReadonlySet<string>) {
      if (fail) throw new Error('저장 실패');
      this.ignored = new Set(next);
    },
  };
}

describe('실행에 실패한 명령은 되돌리기 기록에 남지 않는다', () => {
  it('setIgnored가 던지면 run이 던지고 canUndo는 거짓이다', () => {
    const history = new CommandHistory();
    const store = fakeStore(new Set(['a']), true);
    expect(() => history.run(new ToggleIgnoreCommand(store as never, 'a'))).toThrow('저장 실패');
    expect(history.canUndo()).toBe(false);
    expect(() => history.undo()).not.toThrow();
    expect([...store.ignored]).toEqual(['a']);
  });

  it('숫자·빈 키 토글은 무시 집합을 바꾸지 않는다', () => {
    const history = new CommandHistory();
    const store = fakeStore(new Set<string>());
    history.run(new ToggleIgnoreCommand(store as never, 42 as never));
    history.run(new ToggleIgnoreCommand(store as never, null as never));
    history.run(new ToggleIgnoreCommand(store as never, ''));
    expect(store.ignored.size).toBe(0);
    history.undo();
    history.undo();
    expect(store.ignored.size).toBe(0);
  });

  it('정상 토글과 전체 되돌리기는 그대로 동작한다', () => {
    const history = new CommandHistory();
    const store = fakeStore(new Set<string>());
    history.run(new ToggleIgnoreCommand(store as never, 'a'));
    expect([...store.ignored]).toEqual(['a']);
    history.run(new RestoreAllIgnoresCommand(store as never));
    expect(store.ignored.size).toBe(0);
    history.undo();
    expect([...store.ignored]).toEqual(['a']);
    history.undo();
    expect(store.ignored.size).toBe(0);
  });
});

function fakeResult(spans: unknown[], text = '문장이다.') {
  return {
    doc: {
      sentences: () => [{ text, spans: () => spans }],
    },
  } as never;
}

const spot = { ruleId: 'WEB-079', text: '표현', start: 0, end: 2 };

describe('깨진 검사 결과 사이로 무시 표시를 옮기지 않는다', () => {
  it('다음 결과가 없으면 빈 집합을 돌려준다', () => {
    expect(carryIgnored(fakeResult([spot]), null as never, new Set(['WEB-079:0:2'])).size).toBe(0);
  });

  it('이전 문서가 깨졌으면 빈 집합을 돌려준다', () => {
    expect(carryIgnored({ doc: null } as never, fakeResult([spot]), new Set(['WEB-079:0:2'])).size).toBe(0);
    const throwing = {
      doc: {
        sentences: () => {
          throw new Error('문장 분리 실패');
        },
      },
    } as never;
    expect(carryIgnored(throwing, fakeResult([spot]), new Set(['WEB-079:0:2'])).size).toBe(0);
  });

  it('필드가 빠진 걸린 곳은 undefined 키로 옮겨지지 않는다', () => {
    const carried = carryIgnored(fakeResult([{}]), fakeResult([{}]), new Set(['undefined:undefined:undefined']));
    expect(carried.size).toBe(0);
  });

  it('무시 집합이 집합이 아니면 빈 집합을 돌려준다', () => {
    expect(carryIgnored(fakeResult([spot]), fakeResult([spot]), [] as never).size).toBe(0);
    expect(carryIgnored(fakeResult([spot]), fakeResult([spot]), null as never).size).toBe(0);
  });

  it('온전한 걸린 곳은 여전히 옮겨진다', () => {
    const carried = carryIgnored(fakeResult([spot]), fakeResult([spot]), new Set(['WEB-079:0:2']));
    expect([...carried]).toEqual(['WEB-079:0:2']);
  });
});
