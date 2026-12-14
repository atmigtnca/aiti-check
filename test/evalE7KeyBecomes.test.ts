import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('열쇠가 됩니다 같은 정의 단정 종결도 E-7로 짚음', () => {
  it('"장기적인 신뢰가 사업의 열쇠가 됩니다"를 짚는다', () => {
    expect(hits('장기적인 신뢰가 사업의 열쇠가 됩니다.', 'E-7')).toHaveLength(1);
  });

  it('"현장 경험이 성공의 비결이 되었다"를 짚는다', () => {
    expect(hits('현장 경험이 성공의 비결이 되었다.', 'E-7')).toHaveLength(1);
  });

  it('"중요한 열쇠예요"와 "열쇠가 될 것입니다"를 짚는다', () => {
    expect(hits('협력은 시너지를 창출하는 중요한 열쇠예요.', 'E-7')).toHaveLength(1);
    expect(hits('신뢰는 모든 관계의 열쇠가 될 것입니다.', 'E-7')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('혁신은 미래를 여는 열쇠입니다.', 'E-7')).toHaveLength(1);
    expect(hits('꾸준함이 성공의 비결입니다.', 'E-7')).toHaveLength(1);
  });

  it('문자 열쇠 문장은 짚지 않는다', () => {
    expect(hits('이 자물쇠는 열쇠입니다.', 'E-7')).toEqual([]);
    expect(hits('그는 문을 여는 열쇠를 잃어버렸다.', 'E-7')).toEqual([]);
  });
});
