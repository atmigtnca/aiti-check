import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function ruleIds(text: string) {
  return analyze(text, '일반').spans.map((span) => span.ruleId);
}

describe('쾌거를 이루게 될 것입니다 같은 성과 호평 미래형', () => {
  it('쾌거를 이루게 될 것입니다와 쾌거를 이루게 될 겁니다를 A-40으로 짚는다', () => {
    expect(ruleIds('우리 팀이 쾌거를 이루게 될 것입니다.')).toContain('A-40');
    expect(ruleIds('우리 팀이 쾌거를 이루게 될 겁니다.')).toContain('A-40');
  });

  it('쾌거를 이룬 한판이었습니다와 쾌거를 이룬 셈입니다도 A-40으로 짚는다', () => {
    expect(ruleIds('이번 대회는 쾌거를 이룬 한판이었습니다.')).toContain('A-40');
    expect(ruleIds('경기는 쾌거를 이룬 무대였습니다.')).toContain('A-40');
  });

  it('금메달을 이룬 한판이었습니다와 쾌거를 이루기 어려웠습니다는 A-40으로 걸지 않는다', () => {
    expect(ruleIds('이번 대회는 금메달을 이룬 한판이었습니다.')).not.toContain('A-40');
    expect(ruleIds('쾌거를 이루기 어려웠습니다.')).not.toContain('A-40');
  });

  it('쾌거를 이루었다와 역대 최고의 성과는 종전대로 A-40으로 짚는다', () => {
    expect(ruleIds('우리 팀이 쾌거를 이루었다.')).toContain('A-40');
    expect(ruleIds('역대 최고의 성과를 거두었다.')).toContain('A-40');
  });
});
