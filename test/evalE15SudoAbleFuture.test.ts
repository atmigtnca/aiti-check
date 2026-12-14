import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('효과를 기대할 수도 있을 것입니다 같은 완곡형도 E-15로 짚음', () => {
  it('"이 정책의 효과를 기대할 수도 있을 것입니다"를 짚는다', () => {
    expect(hits('이 정책은 효과를 기대할 수도 있을 것입니다.', 'E-15')).toHaveLength(1);
  });

  it('"그 효과를 기대할 수도 있을 겁니다"와 "새 제도의 효과를 기대할 수도 있을 거예요"도 짚는다', () => {
    expect(hits('이 정책은 효과를 기대할 수도 있을 겁니다.', 'E-15')).toHaveLength(1);
    expect(hits('새 제도는 효과를 기대할 수도 있을 거예요.', 'E-15')).toHaveLength(1);
  });

  it('"효과를 기대할 수 있을 것입니다"는 종전대로 짚는다', () => {
    expect(hits('이 정책은 효과를 기대할 수 있을 것입니다.', 'E-15')).toHaveLength(1);
    expect(hits('이 정책은 효과를 기대할 수 있습니다.', 'E-15')).toHaveLength(1);
  });

  it('효과가 아닌 대상의 기대는 짚지 않는다', () => {
    expect(hits('나는 결과를 기대할 수도 있을 것입니다.', 'E-15')).toEqual([]);
  });
});
