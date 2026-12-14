import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('작은 노력이 큰 변화를 만들 것입니다 같은 미래형도 E-14로 짚음', () => {
  it('"작은 노력이 큰 변화를 만들 것입니다"를 짚는다', () => {
    expect(hits('작은 노력이 큰 변화를 만들 것입니다.', 'E-14')).toHaveLength(1);
  });

  it('"만들 겁니다"·"만들 거예요"와 "이끌 것입니다"·"이끌 겁니다"를 짚는다', () => {
    expect(hits('작은 노력이 큰 변화를 만들 겁니다.', 'E-14')).toHaveLength(1);
    expect(hits('작은 노력이 큰 변화를 만들 거예요.', 'E-14')).toHaveLength(1);
    expect(hits('작은 노력이 새로운 질서를 이끌 것입니다.', 'E-14')).toHaveLength(1);
    expect(hits('작은 노력이 새로운 질서를 이끌 겁니다.', 'E-14')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('작은 노력이 큰 결과를 만든다.', 'E-14')).toHaveLength(1);
    expect(hits('작은 변화가 큰 성과를 가져올 것입니다.', 'E-14')).toHaveLength(1);
  });

  it('격언 틀이 아니거나 만들 수 있도록 문장은 짚지 않는다', () => {
    expect(hits('큰 변화를 만들 것입니다.', 'E-14')).toEqual([]);
    expect(hits('작은 노력이 큰 변화를 만들 수 있도록 교육했다.', 'E-14')).toEqual([]);
  });
});
