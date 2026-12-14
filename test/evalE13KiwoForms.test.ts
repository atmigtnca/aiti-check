import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('역량을 키워 줄 것입니다 같은 융합형도 E-13으로 짚음', () => {
  it('"이 프로그램은 역량을 키워 줄 것입니다"를 짚는다', () => {
    expect(doubled('이 프로그램은 역량을 키워 줄 것입니다.', 'E-13')).toHaveLength(2);
  });

  it('"이 프로그램은 역량을 키워 줄 겁니다"를 짚는다', () => {
    expect(doubled('이 프로그램은 역량을 키워 줄 겁니다.', 'E-13')).toHaveLength(2);
  });

  it('"이 프로그램은 역량을 키워 줄 거예요"를 짚는다', () => {
    expect(doubled('이 프로그램은 역량을 키워 줄 거예요.', 'E-13')).toHaveLength(2);
  });

  it('"이 서비스는 역량을 키워 줍니다"를 짚는다', () => {
    expect(doubled('이 서비스는 역량을 키워 줍니다.', 'E-13')).toHaveLength(2);
  });

  it('"이 강좌는 실력을 키워 줄 것입니다"를 짚는다', () => {
    expect(doubled('이 강좌는 실력을 키워 줄 것입니다.', 'E-13')).toHaveLength(2);
  });

  it('종전 융합형은 그대로 짚는다', () => {
    expect(doubled('이 프로그램은 비용을 낮춰 줄 것입니다.', 'E-13')).toHaveLength(2);
    expect(doubled('이 프로그램은 만족도를 높여 줄 것입니다.', 'E-13')).toHaveLength(2);
  });

  it('주체 없는 문장과 다른 동사 문장은 짚지 않는다', () => {
    expect(doubled('역량을 키워 줄 것입니다.', 'E-13')).toEqual([]);
    expect(doubled('이 프로그램은 역량을 평가합니다.', 'E-13')).toEqual([]);
  });
});
