import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function ruleIds(text: string) {
  return analyze(text, '일반').spans.map((span) => span.ruleId);
}

describe('바로 이 장면에 있다 같은 자기 지시 마무리', () => {
  it('의미는 바로 이 장면에 있다를 A-32로 짚는다', () => {
    expect(ruleIds('의미는 바로 이 장면에 있다.')).toContain('A-32');
  });

  it('가치는 바로 이 대목에 있다와 의의는 바로 이 대목에 있습니다도 A-32로 짚는다', () => {
    expect(ruleIds('가치는 바로 이 대목에 있다.')).toContain('A-32');
    expect(ruleIds('의의는 바로 이 대목에 있습니다.')).toContain('A-32');
  });

  it('의미 문제를 바로 꺼냈다와 이 장면의 의미는 크다는 A-32로 걸지 않는다', () => {
    expect(ruleIds('그는 의미 문제를 바로 이 장면에서 꺼냈다.')).not.toContain('A-32');
    expect(ruleIds('이 장면의 의미는 크다.')).not.toContain('A-32');
  });

  it('의미는 바로 여기에 있다와 가치는 바로 이 자리에 있다는 종전대로 A-32로 짚는다', () => {
    expect(ruleIds('의미는 바로 여기에 있다.')).toContain('A-32');
    expect(ruleIds('가치는 바로 이 자리에 있다.')).toContain('A-32');
  });
});
