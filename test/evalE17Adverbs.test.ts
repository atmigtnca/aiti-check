import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('갈수록 점차 중요해질도 E-17로 짚음', () => {
  it('"데이터 역량은 갈수록 중요해질 것입니다"를 짚는다', () => {
    expect(hits('데이터 역량은 갈수록 중요해질 것입니다.', 'E-17')).toHaveLength(1);
  });

  it('"이 기술은 점차 중요해지고 있습니다"를 짚는다', () => {
    expect(hits('이 기술은 점차 중요해지고 있습니다.', 'E-17')).toHaveLength(1);
  });

  it('"역량은 갈수록 중요해지고 있다"를 짚는다', () => {
    expect(hits('역량은 갈수록 중요해지고 있다.', 'E-17')).toHaveLength(1);
  });

  it('"이 기술은 점차 막중해질 거예요"를 짚는다', () => {
    expect(hits('이 기술은 점차 막중해질 거예요.', 'E-17')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이 기술은 더욱 중요해지고 있습니다.', 'E-17')).toHaveLength(1);
  });

  it('부사 없는 문장과 다른 형용사는 짚지 않는다', () => {
    expect(hits('이 기술은 중요해지고 있습니다.', 'E-17')).toEqual([]);
    expect(hits('날이 갈수록 바빠지고 있습니다.', 'E-17')).toEqual([]);
  });
});
