import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('일자리 창출에 기여해 나가겠습니다 같은 해 나가형도 A-26으로 짚음', () => {
  it('"이 사업은 지역 일자리 창출에 기여해 나가겠습니다"를 짚는다', () => {
    expect(doubled('이 사업은 지역 일자리 창출에 기여해 나가겠습니다.', 'A-26')).toHaveLength(2);
  });

  it('"이 기금은 청년 창업에 기여해 나갈 것입니다"와 "새 제도는 돌봄 공백 해소에 기여해 나가고 있습니다"를 짚는다', () => {
    expect(doubled('이 기금은 청년 창업에 기여해 나갈 것입니다.', 'A-26')).toHaveLength(2);
    expect(doubled('새 제도는 돌봄 공백 해소에 기여해 나가고 있습니다.', 'A-26')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('이 사업은 지역 일자리 창출에 기여하고 있습니다.', 'A-26')).toHaveLength(2);
    expect(doubled('이 기금은 청년 창업에 기여할 수 있을 것입니다.', 'A-26')).toHaveLength(2);
  });

  it('부정 문장은 짚지 않는다', () => {
    expect(doubled('이 사업은 지역 일자리 창출에 기여해 나가지 않겠습니다.', 'A-26')).toEqual([]);
  });
});
