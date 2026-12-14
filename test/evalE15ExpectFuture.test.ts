import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('효과를 기대할 수 있을 것입니다 같은 미래 기대 종결도 E-15로 짚음', () => {
  it('"효과를 기대할 수 있을 것입니다"를 짚는다', () => {
    expect(hits('이 방법은 효과를 기대할 수 있을 것입니다.', 'E-15')).toHaveLength(1);
  });

  it('"효과를 기대해 볼 수 있을 것입니다"를 짚는다', () => {
    expect(hits('이 방법은 효과를 기대해 볼 수 있을 것입니다.', 'E-15')).toHaveLength(1);
  });

  it('"효과를 기대할 수 있을 겁니다"·"기대해 볼 수 있을 거예요"를 짚는다', () => {
    expect(hits('이 방법은 효과를 기대할 수 있을 겁니다.', 'E-15')).toHaveLength(1);
    expect(hits('이 방법은 효과를 기대해 볼 수 있을 거예요.', 'E-15')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이 방법은 효과를 기대합니다.', 'E-15')).toHaveLength(1);
    expect(hits('이 방법은 효과를 기대할 수 있습니다.', 'E-15')).toHaveLength(1);
    expect(hits('이 방법은 효과를 기대하고 있습니다.', 'E-15')).toHaveLength(1);
  });

  it('효과가 아닌 대상의 기대는 짚지 않는다', () => {
    expect(hits('나는 결과를 기대할 수 있을 것입니다.', 'E-15')).toEqual([]);
  });
});
