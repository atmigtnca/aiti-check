import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('깊은 울림을 줄 수도 있을 것입니다 같은 완곡형도 K-6으로 짚음', () => {
  it('"깊은 울림을 줄 수도 있을 것입니다"를 짚는다', () => {
    expect(hits('이 이야기는 깊은 울림을 줄 수도 있을 것입니다.', 'K-6')).toHaveLength(1);
  });

  it('"깊은 울림을 남길 수도 있을 겁니다"와 "깊은 울림을 줄 수도 있을 거예요"도 짚는다', () => {
    expect(hits('이 이야기는 깊은 울림을 남길 수도 있을 겁니다.', 'K-6')).toHaveLength(1);
    expect(hits('이 이야기는 깊은 울림을 줄 수도 있을 거예요.', 'K-6')).toHaveLength(1);
  });

  it('"깊은 울림을 줄 수 있을 것입니다"는 종전대로 짚는다', () => {
    expect(hits('이 이야기는 깊은 울림을 줄 수 있을 것입니다.', 'K-6')).toHaveLength(1);
  });

  it('평서 가능형은 짚지 않는다', () => {
    expect(hits('이 이야기는 깊은 울림을 줄 수 있다.', 'K-6')).toEqual([]);
  });
});
