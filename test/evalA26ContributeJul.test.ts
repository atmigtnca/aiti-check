import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('일자리에 기여해 줄 것입니다 같은 융합형도 A-26으로 짚음', () => {
  it('"이 정책은 일자리에 기여해 줄 것입니다"를 짚는다', () => {
    expect(doubled('이 정책은 일자리에 기여해 줄 것입니다.', 'A-26')).toHaveLength(2);
  });

  it('"성장에 기여해 줄 겁니다"와 "환경에 기여해 주고 있습니다"를 짚는다', () => {
    expect(doubled('이 기술은 성장에 기여해 줄 겁니다.', 'A-26')).toHaveLength(2);
    expect(doubled('이 사업은 환경에 기여해 주고 있습니다.', 'A-26')).toHaveLength(2);
  });

  it('"일자리에 기여해 줄 수 있을 거예요"를 짚는다', () => {
    expect(doubled('이 정책은 일자리에 기여해 줄 수 있을 거예요.', 'A-26')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('이 정책은 일자리에 기여하고 있습니다.', 'A-26')).toHaveLength(2);
    expect(doubled('이 정책은 일자리에 기여할 것입니다.', 'A-26')).toHaveLength(2);
  });

  it('에게 기여하는 문장은 짚지 않는다', () => {
    expect(doubled('그는 선배에게 기여해 줄 것입니다.', 'A-26')).toEqual([]);
  });
});
