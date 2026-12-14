import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('과장해도 지나치지 않습니다 같은 과장형도 K-2로 짚음', () => {
  it('"과장해도 지나치지 않다"를 짚는다', () => {
    expect(hits('이 성과는 과장해도 지나치지 않다.', 'K-2')).toHaveLength(1);
  });

  it('"과장해도 지나치지 않습니다"를 짚는다', () => {
    expect(hits('이 성과는 과장해도 지나치지 않습니다.', 'K-2')).toHaveLength(1);
  });

  it('"과장해도 지나치지 않을 것입니다"를 짚는다', () => {
    expect(hits('이 성과는 과장해도 지나치지 않을 것입니다.', 'K-2')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이 성과는 강조해도 지나치지 않다.', 'K-2')).toHaveLength(1);
    expect(hits('이 성과는 과언이 아니다.', 'K-2')).toHaveLength(1);
  });

  it('과장이라는 낱말만 있는 문장은 짚지 않는다', () => {
    expect(hits('광고가 과장되어 민원이 제기되었다.', 'K-2')).toEqual([]);
  });
});
