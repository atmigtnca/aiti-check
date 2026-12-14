import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('에 기여할 것입니다 같은 미래형도 A-26으로 짚음', () => {
  it('"에 기여할 것입니다"를 짚는다', () => {
    expect(hits('이 사업은 지역 고용에 기여할 것입니다. 이 사업은 지역 고용에 기여할 것입니다.', 'A-26')).toHaveLength(2);
    expect(hits('이 제도는 청년 일자리 창출에 기여할 겁니다. 이 제도는 청년 일자리 창출에 기여할 겁니다.', 'A-26')).toHaveLength(2);
  });

  it('"기여하게 될 것입니다"를 짚는다', () => {
    expect(hits('이 제도는 청년 일자리 창출에 기여하게 될 것입니다. 이 제도는 청년 일자리 창출에 기여하게 될 것입니다.', 'A-26')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이 사업은 고용을 늘리는 데 기여했습니다. 이 사업은 고용을 늘리는 데 기여했습니다.', 'A-26')).toHaveLength(2);
  });

  it('과거 사실과 다른 규칙 문장은 짚지 않는다', () => {
    expect(hits('이 사업이 지역 고용에 기여했습니다. 이 사업이 지역 고용에 기여했습니다.', 'A-26')).toEqual([]);
    expect(hits('이 사업은 지역 고용에 도움이 될 것입니다. 이 사업은 지역 고용에 도움이 될 것입니다.', 'A-26')).toEqual([]);
  });
});
