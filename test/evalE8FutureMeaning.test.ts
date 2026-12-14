import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('미래 의미 전망도 E-8로 짚음', () => {
  it('"의미가 있을 것이다"를 짚는다', () => {
    expect(hits('이 결과는 정책 설계에 의미가 있을 것이다.', 'E-8')).toHaveLength(1);
  });

  it('"큰 의미가 있을 것이다"를 짚는다', () => {
    expect(hits('이번 협약은 지역 경제에 큰 의미가 있을 것이다.', 'E-8')).toHaveLength(1);
  });

  it('"시사하는 바가 클 것이다"를 짚는다', () => {
    expect(hits('사례가 적은 지역일수록 시사하는 바가 클 것이다.', 'E-8')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('속도를 높인 점에서 의미가 있다.', 'E-8')).toHaveLength(1);
    expect(hits('두 도시의 결과가 달라졌다는 점에서 시사하는 바가 큽니다.', 'E-8')).toHaveLength(1);
  });

  it('사전 정의 문장은 짚지 않는다', () => {
    expect(hits('이 단어는 좁은 골목이라는 의미가 있다.', 'E-8')).toEqual([]);
    expect(hits('이 용어에는 이런 의미가 있다.', 'E-8')).toEqual([]);
    expect(hits('이 단어에는 큰 의미가 있다.', 'E-8')).toEqual([]);
  });
});
