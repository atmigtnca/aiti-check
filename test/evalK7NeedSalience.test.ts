import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

function doubled(text: string, ruleId: string): string[] {
  return hits(`${text} ${text}`, ruleId);
}

describe('필요성이 부각될 겁니다 같은 부각형도 K-7로 짚음', () => {
  it('"보안의 필요성이 부각될 겁니다"를 짚는다', () => {
    expect(doubled('보안의 필요성이 부각될 겁니다.', 'K-7')).toHaveLength(2);
  });

  it('"비용 절감의 필요성이 부각되고 있습니다"와 "재택근무의 필요성이 부각될 것입니다"를 짚는다', () => {
    expect(doubled('비용 절감의 필요성이 부각되고 있습니다.', 'K-7')).toHaveLength(2);
    expect(doubled('재택근무의 필요성이 부각될 것입니다.', 'K-7')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(doubled('보안의 필요성이 대두된다.', 'K-7')).toHaveLength(2);
    expect(doubled('데이터 관리의 중요성이 대두된다.', 'K-7')).toHaveLength(2);
  });

  it('필요성이 없는 부각 문장은 짚지 않는다', () => {
    expect(doubled('보안 조치를 부각하고 있습니다.', 'K-7')).toEqual([]);
    expect(doubled('보안 예산이 늘어났습니다.', 'K-7')).toEqual([]);
  });
});
