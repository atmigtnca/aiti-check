import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('역량을 키울 것입니다 같은 미래 어간도 E-13으로 짚음', () => {
  it('"이 프로그램은 역량을 키울 것입니다"를 짚는다', () => {
    expect(doubled('이 프로그램은 역량을 키울 것입니다.', 'E-13')).toHaveLength(2);
  });

  it('"이 프로그램은 역량을 키울 겁니다"를 짚는다', () => {
    expect(doubled('이 프로그램은 역량을 키울 겁니다.', 'E-13')).toHaveLength(2);
  });

  it('"이 프로그램은 비용을 낮출 것입니다"를 짚는다', () => {
    expect(doubled('이 프로그램은 비용을 낮출 것입니다.', 'E-13')).toHaveLength(2);
  });

  it('"이 프로그램은 범위를 넓힐 것입니다"를 짚는다', () => {
    expect(doubled('이 프로그램은 범위를 넓힐 것입니다.', 'E-13')).toHaveLength(2);
  });

  it('"이 프로그램은 격차를 좁힐 것입니다"를 짚는다', () => {
    expect(doubled('이 프로그램은 격차를 좁힐 것입니다.', 'E-13')).toHaveLength(2);
  });

  it('종전 어간은 그대로 짚는다', () => {
    expect(doubled('이 프로그램은 만족도를 높일 것입니다.', 'E-13')).toHaveLength(2);
    expect(doubled('이 프로그램은 역량을 키워 줄 것입니다.', 'E-13')).toHaveLength(2);
  });

  it('다른 동사의 미래형은 짚지 않는다', () => {
    expect(doubled('이 프로그램은 역량을 평가할 것입니다.', 'E-13')).toEqual([]);
  });
});
