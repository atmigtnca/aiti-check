import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function ruleIds(text: string) {
  return analyze(text, '일반').spans.map((span) => span.ruleId);
}

describe('명확해집니다 활용형의 평가 술어', () => {
  it('앞으로 판단은 명확해집니다를 A-22로 짚는다', () => {
    expect(ruleIds('앞으로 판단은 명확해집니다.')).toContain('A-22');
  });

  it('절차는 분명해질 것입니다와 근거는 분명해지고 있습니다도 A-22로 짚는다', () => {
    expect(ruleIds('절차는 분명해질 것입니다.')).toContain('A-22');
    expect(ruleIds('근거는 분명해지고 있습니다.')).toContain('A-22');
    expect(ruleIds('기준은 명확해지고 있다.')).toContain('A-22');
  });

  it('기준은 명확해 보입니다와 문제는 분명해져 있습니다도 A-22로 짚는다', () => {
    expect(ruleIds('기준은 명확해 보입니다.')).toContain('A-22');
    expect(ruleIds('문제는 분명해져 있습니다.')).toContain('A-22');
  });

  it('분명히 말했다와 입장을 명확히 했다는 A-22로 걸지 않는다', () => {
    expect(ruleIds('그는 분명히 말했다.')).not.toContain('A-22');
    expect(ruleIds('입장을 명확히 했다.')).not.toContain('A-22');
  });

  it('명확합니다와 명확해졌다와 명확해 보인다는 종전대로 A-22로 짚는다', () => {
    expect(ruleIds('이 정책은 성과가 분명합니다.')).toContain('A-22');
    expect(ruleIds('판단은 명확해졌다.')).toContain('A-22');
    expect(ruleIds('기준은 명확해 보인다.')).toContain('A-22');
  });
});
