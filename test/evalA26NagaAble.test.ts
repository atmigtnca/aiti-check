import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('일자리 창출에 기여해 나갈 수 있을 것입니다 같은 미래 가능형도 A-26으로 짚음', () => {
  it('"일자리 창출에 기여해 나갈 수 있을 것입니다"를 짚는다', () => {
    expect(doubled('일자리 창출에 기여해 나갈 수 있을 것입니다.', 'A-26')).toHaveLength(2);
  });

  it('"혁신 성장에 기여해 나갈 수 있을 겁니다"와 "지역 발전에 기여해 나갈 수 있을 거예요"를 짚는다', () => {
    expect(doubled('혁신 성장에 기여해 나갈 수 있을 겁니다.', 'A-26')).toHaveLength(2);
    expect(doubled('지역 발전에 기여해 나갈 수 있을 거예요.', 'A-26')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('일자리 창출에 기여해 나갈 것입니다.', 'A-26')).toHaveLength(2);
    expect(doubled('일자리 창출에 기여하고 있습니다.', 'A-26')).toHaveLength(2);
  });

  it('평서 가능형은 짚지 않는다', () => {
    expect(doubled('일자리 창출에 기여해 나갈 수 있습니다.', 'A-26')).toEqual([]);
    expect(doubled('일자리 창출에 기여해 나갈 수 있다.', 'A-26')).toEqual([]);
  });
});
