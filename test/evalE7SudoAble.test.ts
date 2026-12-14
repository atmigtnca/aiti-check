import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('열쇠가 될 수도 있을 것입니다 같은 완곡 미래형도 E-7로 짚음', () => {
  it('"데이터는 성공의 열쇠가 될 수도 있을 것입니다"를 짚는다', () => {
    expect(hits('데이터는 성공의 열쇠가 될 수도 있을 것입니다.', 'E-7')).toHaveLength(1);
  });

  it('"신뢰는 브랜드의 비결이 될 수도 있을 것입니다"를 짚는다', () => {
    expect(hits('신뢰는 브랜드의 비결이 될 수도 있을 것입니다.', 'E-7')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('데이터는 성공의 열쇠가 될 수 있을 것입니다.', 'E-7')).toHaveLength(1);
    expect(hits('데이터는 성공의 열쇠가 될 것입니다.', 'E-7')).toHaveLength(1);
  });

  it('될 수 있습니다 현재형은 종전대로 짚지 않는다', () => {
    expect(hits('데이터는 성공의 열쇠가 될 수 있습니다.', 'E-7')).toEqual([]);
  });
});
