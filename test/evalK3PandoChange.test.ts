import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('판도를 바꾸겠습니다 같은 판도형도 K-3으로 짚음', () => {
  it('"판도를 바꾸겠습니다"를 짚는다', () => {
    expect(hits('이 기술은 판도를 바꾸겠습니다. 새 제도는 판도를 바꾸겠습니다.', 'K-3')).toHaveLength(2);
  });

  it('"판도를 바꿀 것입니다"를 짚는다', () => {
    expect(hits('이 기술은 판도를 바꿀 것입니다. 새 플랫폼은 판도를 바꿀 것입니다.', 'K-3')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이것은 판을 바꾸겠습니다. 우리는 패러다임 전환을 이끌겠습니다.', 'K-3')).toHaveLength(2);
  });

  it('판도를 살폈다 같은 사실 문장은 짚지 않는다', () => {
    expect(hits('그는 판세를 읽었다. 시장은 판도를 살폈다.', 'K-3')).toEqual([]);
  });
});
