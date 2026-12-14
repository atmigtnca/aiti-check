import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function ruleIds(text: string) {
  return analyze(text, '일반').spans.map((span) => span.ruleId);
}

describe('기본이 되었습니다 같은 정의 단정의 완료형', () => {
  it('정확한 기록은 기본이 되었습니다를 E-12로 짚는다', () => {
    expect(ruleIds('정확한 기록은 기본이 되었습니다.')).toContain('E-12');
  });

  it('기록은 핵심이 되었다와 조건은 핵심이 되어 있습니다도 E-12로 짚는다', () => {
    expect(ruleIds('기록은 핵심이 되었다.')).toContain('E-12');
    expect(ruleIds('조건은 핵심이 되어 있습니다.')).toContain('E-12');
  });

  it('기록은 기본이 되어 있다와 이 기준은 바탕이 되었다도 E-12로 짚는다', () => {
    expect(ruleIds('기록은 기본이 되어 있다.')).toContain('E-12');
    expect(ruleIds('이 기준은 바탕이 되었다.')).toContain('E-12');
  });

  it('기본이 되도록 모았다와 기본으로 삼았다는 E-12로 걸지 않는다', () => {
    expect(ruleIds('기본이 되도록 자료를 모았다.')).not.toContain('E-12');
    expect(ruleIds('이 자료는 기본으로 삼았다.')).not.toContain('E-12');
  });

  it('수면은 건강 관리의 기본입니다는 종전대로 E-12로 짚는다', () => {
    expect(ruleIds('수면은 건강 관리의 기본입니다.')).toContain('E-12');
  });
});
