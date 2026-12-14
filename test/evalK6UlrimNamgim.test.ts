import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('깊은 울림을 남겼다도 K-6으로 짚음', () => {
  it('"깊은 울림을 남겼다"를 짚는다', () => {
    expect(hits('이 장면은 깊은 울림을 남겼다. 그 말은 깊은 울림을 남겼습니다.', 'K-6')).toHaveLength(2);
  });

  it('"깊은 울림을 남기고 있습니다"를 짚는다', () => {
    expect(hits('그의 목소리는 깊은 울림을 남기고 있습니다. 이 이야기는 깊은 울림을 남기고 있습니다.', 'K-6')).toHaveLength(2);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('그 영화는 깊은 울림을 주었습니다. 그의 말은 깊은 울림을 주고 있습니다.', 'K-6')).toHaveLength(2);
  });

  it('울림이 없는 감상 문장은 짚지 않는다', () => {
    expect(hits('그는 깊은 인상을 남겼다. 이 노래는 여운을 남겼다.', 'K-6')).toEqual([]);
  });
});
