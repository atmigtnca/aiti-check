import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function ruleIds(text: string) {
  return analyze(text, '일반').spans.map((span) => span.ruleId);
}

describe('효과를 기대합니다 종결의 효과 기대', () => {
  it('긍정적인 효과를 기대합니다를 E-15로 짚는다', () => {
    expect(ruleIds('이 정책은 긍정적인 효과를 기대합니다.')).toContain('E-15');
  });

  it('효과를 기대해 볼 수 있습니다와 기대해 볼 수 있다도 E-15로 짚는다', () => {
    expect(ruleIds('효과를 기대해 볼 수 있습니다.')).toContain('E-15');
    expect(ruleIds('효과를 기대해 볼 수 있다.')).toContain('E-15');
  });

  it('효과를 기대하고 있습니다와 기대하고 있다도 E-15로 짚는다', () => {
    expect(ruleIds('이 정책은 효과를 기대하고 있습니다.')).toContain('E-15');
    expect(ruleIds('이 정책은 효과를 기대하고 있다.')).toContain('E-15');
  });

  it('효과 없이 기대합니다와 아침을 기대합니다는 E-15로 걸지 않는다', () => {
    expect(ruleIds('내일 아침을 기대합니다.')).not.toContain('E-15');
    expect(ruleIds('합격을 기대합니다.')).not.toContain('E-15');
  });

  it('효과를 기대할 수 있습니다는 종전대로 E-15로 짚는다', () => {
    expect(ruleIds('이 정책은 효과를 기대할 수 있습니다.')).toContain('E-15');
    expect(ruleIds('비용 절감 효과를 기대할 수 있다.')).toContain('E-15');
  });
});
