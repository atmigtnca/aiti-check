import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, genre: '일반' | '보고서', ruleId: string): string[] {
  return analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('깊은 울림을 줄 수 있습니다 같은 가능형도 K-6으로 짚음', () => {
  it('"그 한마디는 독자에게 깊은 울림을 줄 수 있습니다"를 짚는다', () => {
    expect(hits('그 한마디는 독자에게 깊은 울림을 줄 수 있습니다.', '일반', 'K-6')).toHaveLength(1);
  });

  it('"짧은 영상 하나가 시청자에게 깊은 울림을 줄 수 있을 것입니다"를 짚는다', () => {
    expect(hits('짧은 영상 하나가 시청자에게 깊은 울림을 줄 수 있을 것입니다.', '일반', 'K-6')).toHaveLength(1);
  });

  it('"마지막 장면은 관객에게 깊은 울림을 줄 수 있을 겁니다"를 짚는다', () => {
    expect(hits('마지막 장면은 관객에게 깊은 울림을 줄 수 있을 겁니다.', '일반', 'K-6')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('그 연설은 청중에게 깊은 울림을 주고 있습니다.', '일반', 'K-6')).toHaveLength(1);
    expect(hits('그 연설은 청중에게 깊은 울림을 줄 것입니다.', '일반', 'K-6')).toHaveLength(1);
  });

  it('부정 문장과 평서 가능형은 짚지 않는다', () => {
    expect(hits('그 한마디는 독자에게 깊은 울림을 줄 수 없습니다.', '일반', 'K-6')).toEqual([]);
    expect(hits('그 한마디는 독자에게 깊은 울림을 줄 수 있다.', '일반', 'K-6')).toEqual([]);
  });
});
