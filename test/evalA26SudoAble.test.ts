import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('성장이 기대될 수도 있을 것입니다 같은 수도 미래형도 A-26으로 짚음', () => {
  it('"성장이 기대될 수도 있을 것입니다"를 짚는다', () => {
    expect(doubled('성장이 기대될 수도 있을 것입니다.', 'A-26')).toHaveLength(2);
  });

  it('"효과가 기대될 수도 있을 겁니다"를 짚는다', () => {
    expect(doubled('효과가 기대될 수도 있을 겁니다.', 'A-26')).toHaveLength(2);
  });

  it('"일자리 창출에 기여할 수도 있을 것입니다"를 짚는다', () => {
    expect(doubled('일자리 창출에 기여할 수도 있을 것입니다.', 'A-26')).toHaveLength(2);
  });

  it('"일자리 창출에 기여해 나갈 수도 있을 것입니다"를 짚는다', () => {
    expect(doubled('일자리 창출에 기여해 나갈 수도 있을 것입니다.', 'A-26')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('성장이 기대될 수 있을 것입니다.', 'A-26')).toHaveLength(2);
    expect(doubled('일자리 창출에 기여할 수 있을 것입니다.', 'A-26')).toHaveLength(2);
    expect(doubled('일자리 창출에 기여해 나갈 수 있을 것입니다.', 'A-26')).toHaveLength(2);
  });

  it('현재형 가능 문장은 짚지 않는다', () => {
    expect(doubled('일자리 창출에 기여할 수 있습니다.', 'A-26')).toEqual([]);
    expect(doubled('일자리 창출에 기여해 나갈 수 있습니다.', 'A-26')).toEqual([]);
  });
});
