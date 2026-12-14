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

describe('성장이 기대될 수 있을 것입니다 같은 미래 가능형도 A-26으로 짚음', () => {
  it('"성장이 기대될 수 있을 것입니다"를 짚는다', () => {
    expect(doubled('성장이 기대될 수 있을 것입니다.', 'A-26')).toHaveLength(2);
  });

  it('"효과가 기대될 수 있을 겁니다"와 "발전이 기대될 수 있을 거예요"와 "회복이 기대될 수 있습니다"를 짚는다', () => {
    expect(doubled('효과가 기대될 수 있을 겁니다.', 'A-26')).toHaveLength(2);
    expect(doubled('발전이 기대될 수 있을 거예요.', 'A-26')).toHaveLength(2);
    expect(doubled('회복이 기대될 수 있습니다.', 'A-26')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('성장이 기대될 것입니다.', 'A-26')).toHaveLength(2);
    expect(doubled('성장이 기대됩니다.', 'A-26')).toHaveLength(2);
  });

  it('기대될 수 있다와 과거형 문장은 짚지 않는다', () => {
    expect(doubled('효과가 기대될 수 있다.', 'A-26')).toEqual([]);
    expect(doubled('회복이 기대될 수 있었습니다.', 'A-26')).toEqual([]);
  });
});
