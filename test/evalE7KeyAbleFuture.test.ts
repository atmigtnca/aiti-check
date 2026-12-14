import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('열쇠가 될 수 있을 것입니다 같은 미래 가능형도 E-7로 짚음', () => {
  it('"데이터는 성공의 열쇠가 될 수 있을 것입니다"를 짚는다', () => {
    expect(hits('데이터는 성공의 열쇠가 될 수 있을 것입니다.', 'E-7')).toHaveLength(1);
  });

  it('"현장 경험은 성공의 비결이 될 수 있을 것입니다"를 짚는다', () => {
    expect(hits('현장 경험은 성공의 비결이 될 수 있을 것입니다.', 'E-7')).toHaveLength(1);
    expect(hits('꾸준함은 실력의 비결이 될 수 있을 거예요.', 'E-7')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('장기적인 신뢰가 사업의 열쇠가 됩니다.', 'E-7')).toHaveLength(1);
    expect(hits('신뢰는 모든 관계의 열쇠가 될 것입니다.', 'E-7')).toHaveLength(1);
  });

  it('될 수 있습니다 문장과 자물쇠 문장은 짚지 않는다', () => {
    expect(hits('데이터는 성공의 열쇠가 될 수 있습니다.', 'E-7')).toEqual([]);
    expect(hits('이 자물쇠는 열쇠입니다.', 'E-7')).toEqual([]);
  });
});
