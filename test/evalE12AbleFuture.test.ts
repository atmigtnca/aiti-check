import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function ruleIds(text: string) {
  return analyze(`${text} ${text}`, '일반').spans.map((span) => span.ruleId);
}

describe('핵심이 될 수 있을 것입니다 같은 미래형도 E-12로 짚음', () => {
  it('"정확한 기록은 핵심이 될 수 있을 것입니다"를 짚는다', () => {
    expect(ruleIds('정확한 기록은 핵심이 될 수 있을 것입니다.')).toEqual(['E-12', 'E-12']);
  });

  it('"이 검증은 기본이 될 수 있을 겁니다"를 짚는다', () => {
    expect(ruleIds('이 검증은 기본이 될 수 있을 겁니다.')).toEqual(['E-12', 'E-12']);
  });

  it('"기록은 핵심이 될 수 있습니다"를 짚는다', () => {
    expect(ruleIds('기록은 핵심이 될 수 있습니다.')).toEqual(['E-12', 'E-12']);
  });

  it('"이 기준은 출발점이 될 수 있을 거예요"를 짚는다', () => {
    expect(ruleIds('이 기준은 출발점이 될 수 있을 거예요.')).toEqual(['E-12', 'E-12']);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(ruleIds('정확한 기록은 기본이 되었습니다.')).toEqual(['E-12', 'E-12']);
    expect(ruleIds('기록은 핵심이 될 것입니다.')).toEqual(['E-12', 'E-12']);
  });

  it('평서 수 있다와 사실 문장은 짚지 않는다', () => {
    expect(ruleIds('기록은 핵심이 될 수 있다.')).toEqual([]);
    expect(ruleIds('기본이 되도록 자료를 모았다.')).toEqual([]);
  });
});
