import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('만들어 낼 것입니다 같은 미래형도 E-14로 짚음', () => {
  it('"작은 씨앗이 큰 숲을 만들어 낼 것입니다"를 짚는다', () => {
    expect(hits('작은 씨앗이 큰 숲을 만들어 낼 것입니다.', 'E-14')).toHaveLength(1);
  });

  it('"사소한 관심이 큰 변화를 이끌어 낼 것입니다"를 짚는다', () => {
    expect(hits('사소한 관심이 큰 변화를 이끌어 낼 것입니다.', 'E-14')).toHaveLength(1);
  });

  it('"작은 행동이 큰 결과를 만들어 줄 것입니다"를 짚는다', () => {
    expect(hits('작은 행동이 큰 결과를 만들어 줄 것입니다.', 'E-14')).toHaveLength(1);
    expect(hits('사소한 관심이 큰 변화를 만들어 줄 거예요.', 'E-14')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('작은 노력이 큰 변화를 만들 것입니다.', 'E-14')).toHaveLength(1);
    expect(hits('작은 변화가 큰 성과를 가져올 것입니다.', 'E-14')).toHaveLength(1);
  });

  it('격언 틀이 아닌 문장은 짚지 않는다', () => {
    expect(hits('큰 숲을 만들어 낼 것입니다.', 'E-14')).toEqual([]);
    expect(hits('작은 가방에 큰 책을 만들어 낼 수 있도록 포장했다.', 'E-14')).toEqual([]);
  });
});
