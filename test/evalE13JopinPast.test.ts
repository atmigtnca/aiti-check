import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function doubled(text: string, ruleId: string): string[] {
  return analyze(`${text} ${text}`, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('이 프로그램은 격차를 좁힌 사례입니다 같은 좁힌·좁혔 과거 어간도 E-13으로 짚음', () => {
  it('"이 프로그램은 격차를 좁힌 사례입니다"를 짚는다', () => {
    expect(doubled('이 프로그램은 격차를 좁힌 사례입니다.', 'E-13')).toHaveLength(2);
  });

  it('"이 프로그램은 격차를 좁혔습니다"를 짚는다', () => {
    expect(doubled('이 프로그램은 격차를 좁혔습니다.', 'E-13')).toHaveLength(2);
  });

  it('"이 방법은 비용을 좁힌 것입니다"를 짚는다', () => {
    expect(doubled('이 방법은 비용을 좁힌 것입니다.', 'E-13')).toHaveLength(2);
  });

  it('종전 어간은 그대로 짚는다', () => {
    expect(doubled('이 프로그램은 만족도를 높인 사례입니다.', 'E-13')).toHaveLength(2);
    expect(doubled('이 프로그램은 역량을 키울 것입니다.', 'E-13')).toHaveLength(2);
  });

  it('효능 동사가 아닌 문장은 짚지 않는다', () => {
    expect(doubled('이 프로그램은 격차를 평가한 사례입니다.', 'E-13')).toEqual([]);
  });
});
