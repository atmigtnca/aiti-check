import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('작은 노력이 큰 성공을 가져다 줄 수 있을 것입니다도 E-14로 짚음', () => {
  it('"작은 노력이 큰 성공을 가져다 줄 수 있을 것입니다"를 짚는다', () => {
    expect(hits('작은 노력이 큰 성공을 가져다 줄 수 있을 것입니다.', 'E-14')).toHaveLength(1);
  });

  it('"사소한 관심이 큰 신뢰를 가져다 줄 수도 있을 것입니다"와 수 있을 겁니다형도 짚는다', () => {
    expect(hits('사소한 관심이 큰 신뢰를 가져다 줄 수도 있을 것입니다.', 'E-14')).toHaveLength(1);
    expect(hits('작은 관심이 큰 울림을 가져다 줄 수 있을 겁니다.', 'E-14')).toHaveLength(1);
  });

  it('"가져다 줄 것입니다"는 종전대로 짚는다', () => {
    expect(hits('사소한 관심이 큰 울림을 가져다 줄 것입니다.', 'E-14')).toHaveLength(1);
  });

  it('격언 틀이 없는 문장은 E-14로 걸지 않는다', () => {
    expect(hits('그는 작은 가방에 큰 책을 가져다 줄 것입니다.', 'E-14')).toEqual([]);
  });
});
