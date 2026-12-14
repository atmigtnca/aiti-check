import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function ruleIds(text: string) {
  return analyze(text, '일반').spans.map((span) => span.ruleId);
}

describe('되어줄 거예요 종결의 성과 예고', () => {
  it('발판이 되어줄 거예요를 A-35로 짚는다', () => {
    expect(ruleIds('이 성과가 발판이 되어줄 거예요.')).toContain('A-35');
  });

  it('밑거름이 되어줄 거예요와 초석이 되어줄 거예요도 A-35로 짚는다', () => {
    expect(ruleIds('이 경험이 밑거름이 되어줄 거예요.')).toContain('A-35');
    expect(ruleIds('이 결과가 초석이 되어줄 거예요.')).toContain('A-35');
  });

  it('과거형이나 발판으로 삼았다는 A-35로 걸지 않는다', () => {
    expect(ruleIds('이 경험이 밑거름이 되었어요.')).not.toContain('A-35');
    expect(ruleIds('그는 이 일을 발판으로 삼았다.')).not.toContain('A-35');
  });

  it('되어줄 것입니다와 토대가 된다는 종전대로 A-35로 짚는다', () => {
    expect(ruleIds('이 지원이 토대가 되어줄 것입니다.')).toContain('A-35');
    expect(ruleIds('이 경험이 밑거름이 된다.')).toContain('A-35');
  });
});
