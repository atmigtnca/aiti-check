import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function ruleIds(text: string) {
  return analyze(text, '일반').spans.map((span) => span.ruleId);
}

describe('이루게 되었다와 역대 최고의 성과와 호평이 이어졌다', () => {
  it('큰 쾌거를 이루게 되었다를 A-40으로 짚는다', () => {
    expect(ruleIds('그는 큰 쾌거를 이루게 되었다.')).toContain('A-40');
  });

  it('쾌거를 이루게 됐습니다도 A-40으로 짚는다', () => {
    expect(ruleIds('그는 쾌거를 이루게 됐습니다.')).toContain('A-40');
  });

  it('역대 최고의 성과를 거두었다와 호평이 이어졌다도 A-40으로 짚는다', () => {
    expect(ruleIds('팀은 역대 최고의 성과를 거두었다.')).toContain('A-40');
    expect(ruleIds('성과에 호평이 이어졌다.')).toContain('A-40');
  });

  it('호평이 이어지고 있다와 역대 최고 성과도 A-40으로 짚는다', () => {
    expect(ruleIds('줄곧 호평이 이어지고 있습니다.')).toContain('A-40');
    expect(ruleIds('역대 최고 성과를 기록했다.')).toContain('A-40');
  });

  it('이루지 못했다와 역대 최고 수준이었다는 A-40으로 걸지 않는다', () => {
    expect(ruleIds('그는 쾌거를 이루지 못했다.')).not.toContain('A-40');
    expect(ruleIds('성과는 역대 최고 수준이었다.')).not.toContain('A-40');
  });

  it('쾌거를 이루었다와 호평을 받았다와 역대 최고의 실적은 종전대로 A-40으로 짚는다', () => {
    expect(ruleIds('그는 쾌거를 이루었다.')).toContain('A-40');
    expect(ruleIds('그는 큰 호평을 받았다.')).toContain('A-40');
    expect(ruleIds('역대 최고의 실적을 기록했다.')).toContain('A-40');
  });
});
