import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('도약의 계기 같은 예고도 A-37로 짚음', () => {
  it('"도약의 계기가 될 것입니다"를 짚는다', () => {
    expect(hits('이 변화는 도약의 계기가 될 것입니다.', 'A-37')).toHaveLength(1);
  });

  it('"성장의 기회가 될 것이다"를 짚는다', () => {
    expect(hits('이 결정은 성장의 기회가 될 것이다.', 'A-37')).toHaveLength(1);
  });

  it('"새로운 여정이 될 것입니다"를 짚는다', () => {
    expect(hits('이 변화는 새로운 여정이 될 것입니다.', 'A-37')).toHaveLength(1);
  });

  it('"새 여정이 될 것입니다"를 짚는다', () => {
    expect(hits('이 변화는 새 여정이 될 것입니다.', 'A-37')).toHaveLength(1);
  });

  it('"새 시대의 시작이 될 것입니다"를 짚는다', () => {
    expect(hits('이 협약은 새 시대의 시작이 될 것입니다.', 'A-37')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이것은 새로운 출발입니다.', 'A-37')).toHaveLength(1);
    expect(hits('이 변화는 변화의 시작이 될 것이다.', 'A-37')).toHaveLength(1);
  });

  it('구체적인 사실 문장은 짚지 않는다', () => {
    expect(hits('그는 도약의 계기를 마련하려고 자료를 모았다.', 'A-37')).toEqual([]);
    expect(hits('그는 새로운 여정을 시작했다.', 'A-37')).toEqual([]);
    expect(hits('시대의 시작을 알리는 행사가 열렸다.', 'A-37')).toEqual([]);
  });
});
