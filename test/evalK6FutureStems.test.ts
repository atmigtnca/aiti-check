import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('깊은 울림을 줄 것입니다 같은 미래형 감상 종결도 K-6으로 짚음', () => {
  it('"깊은 울림을 줄 것입니다"를 짚는다', () => {
    expect(hits('이 연설은 깊은 울림을 줄 것입니다.', 'K-6')).toHaveLength(1);
  });

  it('"깊은 울림을 줄 겁니다"·"깊은 울림을 줄 거예요"를 짚는다', () => {
    expect(hits('이 장면은 깊은 울림을 줄 겁니다.', 'K-6')).toHaveLength(1);
    expect(hits('이 노래는 깊은 울림을 줄 거예요.', 'K-6')).toHaveLength(1);
  });

  it('"메시지를 던질 것입니다"를 짚는다', () => {
    expect(hits('이 선언은 메시지를 던질 것입니다.', 'K-6')).toHaveLength(1);
    expect(hits('이 발언은 메시지를 던질 겁니다.', 'K-6')).toHaveLength(1);
  });

  it('"메시지를 던져 주었다"를 짚는다', () => {
    expect(hits('이 선언은 메시지를 던져 주었다.', 'K-6')).toHaveLength(1);
  });

  it('"의미를 새길 것입니다"·"의미를 새길 거예요"를 짚는다', () => {
    expect(hits('이 기록은 의미를 새길 것입니다.', 'K-6')).toHaveLength(1);
    expect(hits('이 장면은 의미를 새길 거예요.', 'K-6')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이 연설은 깊은 울림을 주었습니다.', 'K-6')).toHaveLength(1);
    expect(hits('이 선언은 메시지를 던졌습니다.', 'K-6')).toHaveLength(1);
    expect(hits('그는 이 사건의 의미를 새기고 있다.', 'K-6')).toHaveLength(1);
  });

  it('완곡한 가능형과 사실 문장은 짚지 않는다', () => {
    expect(hits('이 연설은 깊은 울림을 줄 수 있다.', 'K-6')).toEqual([]);
    expect(hits('이 장면은 의미를 새길 수 있다.', 'K-6')).toEqual([]);
    expect(hits('그는 공을 던질 것입니다.', 'K-6')).toEqual([]);
  });
});
