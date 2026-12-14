import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('깊은 울림을 남겨 줄 것입니다 같은 융합형도 K-6으로 짚음', () => {
  it('"이 경험은 깊은 울림을 남겨 줄 것입니다"를 짚는다', () => {
    expect(hits('이 경험은 깊은 울림을 남겨 줄 것입니다.', 'K-6')).toHaveLength(1);
  });

  it('"강한 메시지를 던져 줄 것입니다"와 "깊은 의미를 새겨 줄 겁니다"를 짚는다', () => {
    expect(hits('이 발언은 강한 메시지를 던져 줄 것입니다.', 'K-6')).toHaveLength(1);
    expect(hits('이 경험은 깊은 의미를 새겨 줄 겁니다.', 'K-6')).toHaveLength(1);
  });

  it('"깊은 울림을 남겨 줄 수 있을 거예요"를 짚는다', () => {
    expect(hits('이 경험은 깊은 울림을 남겨 줄 수 있을 거예요.', 'K-6')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이 경험은 깊은 울림을 남길 것입니다.', 'K-6')).toHaveLength(1);
    expect(hits('이 발언은 강한 메시지를 던져 주었습니다.', 'K-6')).toHaveLength(1);
  });

  it('객체가 다른 줄 종결은 짚지 않는다', () => {
    expect(hits('그는 음식을 남겨 줄 것입니다.', 'K-6')).toEqual([]);
    expect(hits('그는 서류를 새겨 줄 것입니다.', 'K-6')).toEqual([]);
  });
});
