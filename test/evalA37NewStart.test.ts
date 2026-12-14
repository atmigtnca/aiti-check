import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('새로운 시작·출발 예고도 A-37로 짚음', () => {
  it('"새로운 출발이 될 것이다"를 짚는다', () => {
    expect(hits('이 협약은 새로운 출발이 될 것이다.', 'A-37')).toHaveLength(1);
  });

  it('"새로운 시작이 될 수 있다"를 짚는다', () => {
    expect(hits('이 변화는 새로운 시작이 될 수 있다.', 'A-37')).toHaveLength(1);
  });

  it('"새 출발이 될 것입니다"를 짚는다', () => {
    expect(hits('이 변화는 새 출발이 될 것입니다.', 'A-37')).toHaveLength(1);
  });

  it('"또 다른 출발이 될 거예요"를 짚는다', () => {
    expect(hits('이 변화는 또 다른 출발이 될 거예요.', 'A-37')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이것은 새로운 출발입니다.', 'A-37')).toHaveLength(1);
    expect(hits('이 변화는 변화의 시작이 될 것이다.', 'A-37')).toHaveLength(1);
  });

  it('구체적인 사실 문장은 짚지 않는다', () => {
    expect(hits('그는 새 직장에서 새로운 출발을 하게 되었다.', 'A-37')).toEqual([]);
  });
});
