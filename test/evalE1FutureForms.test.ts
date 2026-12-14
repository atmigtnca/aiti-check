import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string, genre?: Parameters<typeof analyze>[1]): string[] {
  return analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('막연한 효과 주장의 미래형·가능형도 E-1로 짚음', () => {
  it('"도움이 될 것이다"를 짚는다', () => {
    expect(hits('이 자료는 실무에 도움이 될 것이다.', 'E-1')).toHaveLength(1);
  });

  it('"도움이 될 수 있다"라는 완곡한 가능형은 종전대로 짚지 않는다', () => {
    expect(hits('꾸준한 기록은 실력을 키우는 데 도움이 될 수 있다.', 'E-1')).toEqual([]);
  });

  it('"효과가 있을 것이다"를 짚는다', () => {
    expect(hits('이 방법은 효과가 있을 것이다.', 'E-1')).toHaveLength(1);
  });

  it('"효과가 있을 수 있다"라는 완곡한 가능형은 종전대로 짚지 않는다', () => {
    expect(hits('이 방법은 효과가 있을 수 있다.', 'E-1')).toEqual([]);
  });

  it('"효과적일 것이다"를 짚는다', () => {
    expect(hits('이 방법은 효과적일 것이다.', 'E-1')).toHaveLength(1);
  });

  it('"효과적일 수 있다"라는 완곡한 가능형은 종전대로 짚지 않는다', () => {
    expect(hits('이 방법은 효과적일 수 있다.', 'E-1')).toEqual([]);
  });

  it('"효과를 줄 것이다"를 짚는다', () => {
    expect(hits('이 방법은 효과를 줄 것이다.', 'E-1')).toHaveLength(1);
  });

  it('"효과를 줄 수 있다"라는 완곡한 가능형은 종전대로 짚지 않는다', () => {
    expect(hits('이 방법은 효과를 줄 수 있다.', 'E-1')).toEqual([]);
  });
  it('논문에서는 종전대로 짚지 않는다', () => {
    expect(hits('이 자료는 실무에 도움이 될 것이다.', 'E-1', '논문')).toEqual([]);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이 자료는 실무에 도움이 되었다.', 'E-1')).toHaveLength(1);
    expect(hits('이 방법은 사업에 영향을 미칠 것이다.', 'E-1')).toHaveLength(1);
  });

  it('구체적인 사실 문장은 짚지 않는다', () => {
    expect(hits('이 약은 통증을 줄여 줍니다. 복용량은 하루 두 번입니다.', 'E-1')).toEqual([]);
  });
});
