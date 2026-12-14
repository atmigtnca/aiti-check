import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function ruleIds(text: string) {
  return analyze(text, '일반').spans.map((span) => span.ruleId);
}

describe('명확해질 거예요와 명확하게 됩니다의 평가 술어', () => {
  it('기준은 명확해질 거예요를 A-22로 짚는다', () => {
    expect(ruleIds('기준은 명확해질 거예요.')).toContain('A-22');
  });

  it('절차는 분명해질 겁니다도 A-22로 짚는다', () => {
    expect(ruleIds('절차는 분명해질 겁니다.')).toContain('A-22');
  });

  it('판단은 명확하게 됩니다와 문제는 분명하게 보입니다도 A-22로 짚는다', () => {
    expect(ruleIds('판단은 명확하게 됩니다.')).toContain('A-22');
    expect(ruleIds('문제는 분명하게 보입니다.')).toContain('A-22');
  });

  it('기준은 명확하게 보일 것입니다도 A-22로 짚는다', () => {
    expect(ruleIds('기준은 명확하게 보일 것입니다.')).toContain('A-22');
  });

  it('기준을 명확하게 제시했다와 분명하게 말했는 A-22로 걸지 않는다', () => {
    expect(ruleIds('그는 기준을 명확하게 제시했다.')).not.toContain('A-22');
    expect(ruleIds('그는 분명하게 말했다.')).not.toContain('A-22');
  });

  it('명확해질 것입니다와 명확해 보입니다는 종전대로 A-22로 짚는다', () => {
    expect(ruleIds('근거는 명확해질 것입니다.')).toContain('A-22');
    expect(ruleIds('기준은 명확해 보입니다.')).toContain('A-22');
  });
});
