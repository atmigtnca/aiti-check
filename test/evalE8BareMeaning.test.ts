import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('의미가 있다 같은 bare 현재형도 E-8로 짚음', () => {
  it('"중요한 의미가 있다"와 "큰 의미가 있다"를 짚는다', () => {
    expect(hits('이 결과는 중요한 의미가 있다.', 'E-8')).toHaveLength(1);
    expect(hits('이 조사는 정책에 큰 의미가 있다.', 'E-8')).toHaveLength(1);
  });

  it('"의미가 있습니다"와 "의미가 있어요"를 짚는다', () => {
    expect(hits('이 결과는 중요한 의미가 있습니다.', 'E-8')).toHaveLength(1);
    expect(hits('이 결과는 의미가 있어요.', 'E-8')).toHaveLength(1);
  });

  it('"의미를 가집니다"를 짚는다', () => {
    expect(hits('이 결과는 중요한 의미를 가집니다.', 'E-8')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('속도를 높인 점에서 의미가 있다.', 'E-8')).toHaveLength(1);
    expect(hits('이 결과는 정책 설계에 의미가 있을 것이다.', 'E-8')).toHaveLength(1);
    expect(hits('이 결과는 중요한 의미를 가지고 있다.', 'E-8')).toHaveLength(1);
  });

  it('사전 정의 문장은 짚지 않는다', () => {
    expect(hits('이 단어에는 큰 의미가 있다.', 'E-8')).toEqual([]);
    expect(hits('이 단어는 좁은 골목이라는 의미가 있다.', 'E-8')).toEqual([]);
    expect(hits('이 용어에는 이런 의미가 있다.', 'E-8')).toEqual([]);
  });
});
