import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('의미를 새길 수 있을 것입니다 같은 미래형도 K-6으로 짚음', () => {
  it('"의미를 새길 수 있을 것입니다"를 짚는다', () => {
    expect(doubled('의미를 새길 수 있을 것입니다.', 'K-6')).toHaveLength(2);
  });

  it('"메시지를 던질 수 있을 것입니다"를 짚는다', () => {
    expect(doubled('메시지를 던질 수 있을 것입니다.', 'K-6')).toHaveLength(2);
  });

  it('"메시지를 던질 수 있을 겁니다"를 짚는다', () => {
    expect(doubled('메시지를 던질 수 있을 겁니다.', 'K-6')).toHaveLength(2);
  });

  it('"의미를 새길 수 있습니다"를 짚는다', () => {
    expect(doubled('의미를 새길 수 있습니다.', 'K-6')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('의미를 새길 것입니다.', 'K-6')).toHaveLength(2);
    expect(doubled('깊은 울림을 줄 수 있을 것입니다.', 'K-6')).toHaveLength(2);
  });

  it('사실 문장은 짚지 않는다', () => {
    expect(doubled('글에 의미를 새겨 적었다.', 'K-6')).toEqual([]);
    expect(doubled('공을 멀리 던질 수 있습니다.', 'K-6')).toEqual([]);
  });
});
