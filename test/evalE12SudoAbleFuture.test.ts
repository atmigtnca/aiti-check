import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function ruleIds(text: string) {
  return analyze(`${text} ${text}`, '일반').spans.map((span) => span.ruleId);
}

describe('기본이 될 수도 있을 것입니다 같은 완곡형도 E-12로 짚음', () => {
  it('"업무의 기본이 될 수도 있을 것입니다"를 짚는다', () => {
    expect(ruleIds('이 기능은 업무의 기본이 될 수도 있을 것입니다.')).toEqual(['E-12', 'E-12']);
  });

  it('"안전의 핵심이 될 수도 있을 겁니다"를 짚는다', () => {
    expect(ruleIds('데이터는 안전의 핵심이 될 수도 있을 겁니다.')).toEqual(['E-12', 'E-12']);
  });

  it('"모든 작업의 조건이 될 수도 있을 거예요"를 짚는다', () => {
    expect(ruleIds('이 검증은 모든 작업의 조건이 될 수도 있을 거예요.')).toEqual(['E-12', 'E-12']);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(ruleIds('정확한 기록은 핵심이 될 수 있을 것입니다.')).toEqual(['E-12', 'E-12']);
    expect(ruleIds('기록은 핵심이 될 것입니다.')).toEqual(['E-12', 'E-12']);
  });

  it('평서 수 있다와 수도 있다 사실 문장은 짚지 않는다', () => {
    expect(ruleIds('기록은 핵심이 될 수 있다.')).toEqual([]);
    expect(ruleIds('기록은 핵심이 될 수도 있다.')).toEqual([]);
  });
});
