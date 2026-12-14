import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

function doubled(text: string, ruleId: string): string[] {
  return hits(`${text} ${text}`, ruleId);
}

describe('한 걸음 더 나아갈 수 있을 것입니다 같은 미래 가능형도 A-37로 짚음', () => {
  it('"한 걸음 더 나아갈 수 있을 것입니다"를 짚는다', () => {
    expect(doubled('한 걸음 더 나아갈 수 있을 것입니다.', 'A-37')).toHaveLength(2);
  });

  it('"한 단계 더 도약할 수 있을 겁니다"와 "한 걸음 더 나아갈 수 있습니다"를 짚는다', () => {
    expect(doubled('한 단계 더 도약할 수 있을 겁니다.', 'A-37')).toHaveLength(2);
    expect(doubled('한 걸음 더 나아갈 수 있습니다.', 'A-37')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('한 걸음 더 나아갈 것입니다.', 'A-37')).toHaveLength(2);
    expect(doubled('한 단계 더 도약하겠습니다.', 'A-37')).toHaveLength(2);
  });

  it('과거 사실 문장은 짚지 않는다', () => {
    expect(doubled('한 걸음 더 나아갈 수 있었습니다.', 'A-37')).toEqual([]);
    expect(doubled('한 단계 더 도약했습니다.', 'A-37')).toEqual([]);
  });
});
