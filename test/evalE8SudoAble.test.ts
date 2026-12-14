import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('시사하는 바가 클 수도 있을 것입니다 같은 완곡 미래형도 E-8로 짚음', () => {
  it('"이 결과는 시사하는 바가 클 수도 있을 것입니다"를 짚는다', () => {
    expect(hits('이 결과는 시사하는 바가 클 수도 있을 것입니다.', 'E-8')).toHaveLength(1);
  });

  it('"이 변화는 중요한 의미를 지닐 수도 있을 것입니다"와 "이 선택은 의미가 있을 수도 있을 것입니다"를 짚는다', () => {
    expect(hits('이 변화는 중요한 의미를 지닐 수도 있을 것입니다.', 'E-8')).toHaveLength(1);
    expect(hits('이 선택은 의미가 있을 수도 있을 것입니다.', 'E-8')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이 결과는 시사하는 바가 클 수 있을 것입니다.', 'E-8')).toHaveLength(1);
    expect(hits('이 변화는 중요한 의미를 지닐 수 있을 것입니다.', 'E-8')).toHaveLength(1);
  });

  it('사전 정의 문장은 짚지 않는다', () => {
    expect(hits('이 단어는 좁은 골목이라는 의미가 있다.', 'E-8')).toEqual([]);
  });
});
