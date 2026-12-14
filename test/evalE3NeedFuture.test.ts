import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('마련되어야 할 필요가 있을 것입니다 같은 미래형도 E-3으로 짚음', () => {
  it('"마련되어야 할 필요가 있을 것입니다"를 짚는다', () => {
    expect(hits('기준이 마련되어야 할 필요가 있을 것입니다. 문제가 해결되어야 할 필요가 있을 것입니다. 준비가 되어야 할 필요가 있을 것입니다.', 'E-3')).toHaveLength(3);
  });

  it('"확대되어야 할 필요가 있을 겁니다"와 "제출돼야 할 필요가 있을 거예요"를 짚는다', () => {
    expect(hits('대상이 확대되어야 할 필요가 있을 겁니다. 서류가 제출돼야 할 필요가 있을 거예요. 일정이 조정돼야 할 필요가 있을 것입니다.', 'E-3')).toHaveLength(3);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('기준이 마련되어야 할 필요가 있다. 문제가 해결되어야 할 필요가 있습니다. 준비가 되어야 할 필요가 있다.', 'E-3')).toHaveLength(3);
  });

  it('필요가 있을 것입니다만 있는 문장과 사실 문장은 짚지 않는다', () => {
    expect(hits('자료 검토가 필요합니다. 자료 검토가 필요합니다. 자료 검토가 필요합니다.', 'E-3')).toEqual([]);
    expect(hits('기준이 이미 마련되었습니다. 서류를 어제 제출했습니다.', 'E-3')).toEqual([]);
  });
});
