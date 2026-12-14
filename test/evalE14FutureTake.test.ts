import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('가져올 것입니다 같은 미래형도 E-14로 짚음', () => {
  it('"작은 변화가 큰 성과를 가져올 것입니다"를 짚는다', () => {
    expect(hits('작은 변화가 큰 성과를 가져올 것입니다.', 'E-14')).toHaveLength(1);
  });

  it('"작은 시도가 큰 변화를 가져올 것이다"와 "가져올 거예요"를 짚는다', () => {
    expect(hits('작은 시도가 큰 변화를 가져올 것이다.', 'E-14')).toHaveLength(1);
    expect(hits('작은 행동이 놀라운 결과를 가져올 거예요.', 'E-14')).toHaveLength(1);
  });

  it('"가져다 줄 것입니다"도 짚는다', () => {
    expect(hits('사소한 관심이 큰 울림을 가져다 줄 것입니다.', 'E-14')).toHaveLength(1);
    expect(hits('작은 관심이 큰 신뢰를 가져다 줄 것이다.', 'E-14')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('작은 변화가 큰 성과를 가져옵니다.', 'E-14')).toHaveLength(1);
    expect(hits('작은 노력이 큰 결과를 만든다.', 'E-14')).toHaveLength(1);
  });

  it('격언이 아닌 문장은 짚지 않는다', () => {
    expect(hits('작은 가방에 큰 책을 가져올 수 있도록 포장했다.', 'E-14')).toEqual([]);
    expect(hits('큰 성과를 가져올 것입니다.', 'E-14')).toEqual([]);
  });
});
