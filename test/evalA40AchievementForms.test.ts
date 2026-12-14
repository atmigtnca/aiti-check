import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function ruleIds(text: string) {
  return analyze(text, '일반').spans.map((span) => span.ruleId);
}

describe('쾌거를 이뤘다와 역대 최고의 실적', () => {
  it('큰 쾌거를 이뤘다를 A-40으로 짚는다', () => {
    expect(ruleIds('그는 큰 쾌거를 이뤘다.')).toContain('A-40');
  });

  it('쾌거를 이뤄냈다와 역대 최고의 실적을 기록했다도 A-40으로 짚는다', () => {
    expect(ruleIds('그는 쾌거를 이뤄냈다.')).toContain('A-40');
    expect(ruleIds('역대 최고의 실적을 기록했다.')).toContain('A-40');
  });

  it('이루지 못했고 최고 수준이었다는 A-40으로 걸지 않는다', () => {
    expect(ruleIds('그는 쾌거를 이루지 못했다.')).not.toContain('A-40');
    expect(ruleIds('실적이 역대 최고 수준이었다.')).not.toContain('A-40');
  });

  it('쾌거를 이루었다와 역대 최고 실적은 종전대로 A-40으로 짚는다', () => {
    expect(ruleIds('그는 쾌거를 이루었다.')).toContain('A-40');
    expect(ruleIds('역대 최고 실적을 달성했다.')).toContain('A-40');
  });
});
