import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { spanKey } from '../src/prompt/promptBuilder';
import { carryIgnored } from '../src/state/ignoredCarryOver';

const TWICE = '이 문제에 있어 중요하다. 이 문제에 있어 중요하다. 결론적으로 좋다.';
const THRICE = `${TWICE} 이 문제에 있어 중요하다.`;

function keysOf(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => spanKey(span));
}

describe('다시 검사할 때 무시 이어 가기', () => {
  it('같은 문장이 두 번 있어도 무시한 곳 하나만 이어진다', () => {
    const first = analyze(TWICE, '일반');
    const ignored = new Set([keysOf(TWICE, 'WEB-079')[0]]);
    const next = analyze(`${TWICE} 덧붙인 문장이다.`, '일반');
    expect([...carryIgnored(first, next, ignored)]).toEqual([keysOf(`${TWICE} 덧붙인 문장이다.`, 'WEB-079')[0]]);
  });

  it('세 문장 가운데 가운데를 무시하면 다음 검사에서도 가운데가 남는다', () => {
    const first = analyze(THRICE, '일반');
    const ignored = new Set([keysOf(THRICE, 'WEB-079')[1]]);
    const edited = THRICE.replace('결론적으로', '그러므로');
    const next = analyze(edited, '일반');
    expect([...carryIgnored(first, next, ignored)]).toEqual([keysOf(edited, 'WEB-079')[1]]);
  });

  it('같은 문장 두 곳을 모두 무시하면 두 곳 모두 이어진다', () => {
    const first = analyze(TWICE, '일반');
    const ignored = new Set(keysOf(TWICE, 'WEB-079'));
    expect(carryIgnored(first, analyze(TWICE, '일반'), ignored).size).toBe(2);
  });

  it('무시한 문장을 고치면 무시는 이어지지 않는다', () => {
    const first = analyze('결론적으로 좋다. 결과적으로 나쁘다.', '일반');
    const ignored = new Set(keysOf('결론적으로 좋다. 결과적으로 나쁘다.', 'D-1'));
    const next = analyze('결론적으로 좋은 글이다. 결과적으로 나쁘다.', '일반');
    expect(carryIgnored(first, next, ignored).size).toBe(0);
  });

  it('무시가 없거나 이전 검사가 없으면 빈 집합이다', () => {
    const first = analyze(TWICE, '일반');
    const next = analyze(TWICE, '일반');
    expect(carryIgnored(first, next, new Set()).size).toBe(0);
    expect(carryIgnored(null, next, new Set(keysOf(TWICE, 'WEB-079'))).size).toBe(0);
  });

  it('같은 표현이라도 다른 문장이면 이어지지 않는다', () => {
    const first = analyze('결론적으로 좋다. 결과적으로 나쁘다.', '일반');
    const ignored = new Set(keysOf('결론적으로 좋다. 결과적으로 나쁘다.', 'D-1'));
    const next = analyze('그러므로 좋다. 결론적으로 나쁘다.', '일반');
    expect(carryIgnored(first, next, ignored).size).toBe(0);
  });
});
