import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, genre: '일반' | '논문', ruleId: string): string[] {
  return analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('효과로 이어질 수도 있을 것입니다 같은 완곡형도 E-9로 짚음', () => {
  it('"효과로 이어질 수도 있을 것입니다"를 짚는다', () => {
    expect(hits('이 변화는 효과로 이어질 수도 있을 것입니다. 이 변화는 비용 절감으로 이어질 수도 있을 것입니다.', '일반', 'E-9')).toHaveLength(2);
  });

  it('"성과로 이어질 수도 있을 겁니다"를 짚는다', () => {
    expect(hits('이 변화는 성과로 이어질 수도 있을 겁니다. 이 변화는 변화로 이어질 수도 있을 거예요.', '일반', 'E-9')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('비용 증가로 이어질 수 있다. 인원 감소로 이어질 수 있다.', '일반', 'E-9')).toHaveLength(2);
    expect(hits('이 변화는 효과로 이어질 수 있을 것입니다. 이 변화는 성과로 이어질 것입니다.', '일반', 'E-9')).toHaveLength(2);
  });

  it('평서 수도 있습니다와 사실 문장은 짚지 않는다', () => {
    expect(hits('이 변화는 효과로 이어질 수도 있습니다. 이 변화는 성과로 이어질 수도 있습니다.', '일반', 'E-9')).toEqual([]);
    expect(hits('자료는 효과로 이어졌습니다. 결과는 성과로 이어졌습니다.', '일반', 'E-9')).toEqual([]);
  });
});
