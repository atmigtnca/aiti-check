import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, genre: '일반' | '보고서' | '메일', ruleId: string): string[] {
  return analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('작은 노력이 큰 성공을 가져올 수 있을 것입니다 같은 가능형도 E-14로 짚음', () => {
  it('"작은 노력이 큰 성공을 가져올 수 있을 것입니다"를 짚는다', () => {
    expect(hits('작은 노력이 큰 성공을 가져올 수 있을 것입니다.', '일반', 'E-14')).toHaveLength(1);
  });

  it('"작은 관심이 큰 변화를 만들어 낼 수 있을 것입니다"와 "작은 씨앗이 큰 숲을 만들어 줄 수 있을 것입니다"를 짚는다', () => {
    expect(hits('작은 관심이 큰 변화를 만들어 낼 수 있을 것입니다.', '일반', 'E-14')).toHaveLength(1);
    expect(hits('작은 씨앗이 큰 숲을 만들어 줄 수 있을 것입니다.', '일반', 'E-14')).toHaveLength(1);
  });

  it('"작은 습관이 큰 변화를 가져올 수도 있을 것입니다"를 짚는다', () => {
    expect(hits('작은 습관이 큰 변화를 가져올 수도 있을 것입니다.', '일반', 'E-14')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('작은 씨앗이 큰 숲을 만들어 낼 것입니다.', '일반', 'E-14')).toHaveLength(1);
    expect(hits('작은 노력이 큰 성공을 가져올 것입니다.', '일반', 'E-14')).toHaveLength(1);
    expect(hits('작은 씨앗이 큰 숲을 만든다.', '일반', 'E-14')).toHaveLength(1);
  });

  it('격언 틀이 아닌 문장에서는 짚지 않는다', () => {
    expect(hits('작은 도구가 큰 가방에 들어갑니다.', '일반', 'E-14')).toEqual([]);
  });
});
