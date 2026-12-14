import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('기대될 거예요 같은 미래형도 A-26으로 짚음', () => {
  it('"효과가 기대될 겁니다"와 "성장이 기대될 겁니다"를 짚는다', () => {
    expect(hits('효과가 기대될 겁니다. 성장이 기대될 겁니다.', 'A-26')).toHaveLength(2);
  });

  it('"효과가 기대될 거예요"와 "개선이 기대될 것이에요"를 짚는다', () => {
    expect(hits('효과가 기대될 거예요. 개선이 기대될 거예요.', 'A-26')).toHaveLength(2);
    expect(hits('개선이 기대될 것이에요. 회복이 기대될 것이에요.', 'A-26')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('효과가 기대될 것입니다. 성장이 기대될 것입니다.', 'A-26')).toHaveLength(2);
    expect(hits('성과가 기대됩니다. 성장이 기대됩니다.', 'A-26')).toHaveLength(2);
  });

  it('목록 밖 주어와 사실 문장은 짚지 않는다', () => {
    expect(hits('인기가 기대될 겁니다. 인기가 기대될 겁니다.', 'A-26')).toEqual([]);
    expect(hits('내년 예산이 확정될 겁니다. 내년 예산이 확정될 겁니다.', 'A-26')).toEqual([]);
  });
});
