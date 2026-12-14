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

describe('기여하게 될 수도 있을 것입니다 같은 완곡형도 A-26으로 짚음', () => {
  it('"이 사업은 일자리에 기여하게 될 수도 있을 것입니다"를 짚는다', () => {
    expect(doubled('이 사업은 일자리에 기여하게 될 수도 있을 것입니다.', 'A-26')).toHaveLength(2);
  });

  it('"이 정책은 성장에 기여하게 될 수도 있을 것입니다"와 "이 사업은 일자리에 기여해 갈 수도 있을 것입니다"를 짚는다', () => {
    expect(doubled('이 정책은 성장에 기여하게 될 수도 있을 것입니다.', 'A-26')).toHaveLength(2);
    expect(doubled('이 사업은 일자리에 기여해 갈 수도 있을 것입니다.', 'A-26')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('이 사업은 일자리에 기여할 수도 있을 것입니다.', 'A-26')).toHaveLength(2);
    expect(doubled('이 사업은 일자리에 기여해 나갈 수도 있을 것입니다.', 'A-26')).toHaveLength(2);
  });

  it('과거 사실 문장은 짚지 않는다', () => {
    expect(doubled('이 사업은 일자리에 기여했습니다.', 'A-26')).toEqual([]);
  });
});
