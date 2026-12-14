import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function ruleIds(text: string) {
  return analyze(text, '일반').spans.map((span) => span.ruleId);
}

describe('확충할 계획입니다 같은 확충·개선 예고', () => {
  it('지원 대상을 확충할 계획입니다와 절차를 개선해 나갈 계획입니다를 A-36으로 짚는다', () => {
    expect(ruleIds('정부는 지원 대상을 확충할 계획입니다.')).toContain('A-36');
    expect(ruleIds('절차를 개선해 나갈 계획입니다.')).toContain('A-36');
  });

  it('인프라를 확충해 나갈 예정입니다와 확충해 나가겠습니다도 A-36으로 짚는다', () => {
    expect(ruleIds('인프라를 확충해 나갈 예정입니다.')).toContain('A-36');
    expect(ruleIds('지원 규모를 확충해 나가겠습니다.')).toContain('A-36');
  });

  it('지원 대상을 확충했습니다와 절차를 개선했습니다는 A-36으로 걸지 않는다', () => {
    expect(ruleIds('정부는 지원 대상을 확충했습니다.')).not.toContain('A-36');
    expect(ruleIds('절차를 개선했습니다.')).not.toContain('A-36');
  });

  it('절차를 점검할 계획이다와 역량을 집중할 계획입니다는 종전대로 A-36으로 짚는다', () => {
    expect(ruleIds('절차를 점검할 계획이다.')).toContain('A-36');
    expect(ruleIds('역량을 집중할 계획입니다.')).toContain('A-36');
  });
});
