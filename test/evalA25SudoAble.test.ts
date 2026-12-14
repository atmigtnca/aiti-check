import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, genre: '일반' | '보고서' | '메일', ruleId: string): string[] {
  return analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('사랑을 받을 수도 있을 것입니다 같은 수도 미래형도 A-25로 짚음', () => {
  it('"이 제품은 사랑을 받을 수도 있을 것입니다"를 짚는다', () => {
    expect(hits('이 제품은 사랑을 받을 수도 있을 것입니다.', '일반', 'A-25')).toHaveLength(1);
  });

  it('"주목을 받을 수도 있을 것입니다"와 "호평을 받을 수도 있을 것입니다"를 짚는다', () => {
    expect(hits('이 기술은 주목을 받을 수도 있을 것입니다.', '일반', 'A-25')).toHaveLength(1);
    expect(hits('이 제품은 호평을 받을 수도 있을 것입니다.', '일반', 'A-25')).toHaveLength(1);
  });

  it('"돋보일 수도 있을 것입니다"를 짚는다', () => {
    expect(hits('이 제품은 돋보일 수도 있을 것입니다.', '일반', 'A-25')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('이 제품은 관심을 받을 것입니다.', '일반', 'A-25')).toHaveLength(1);
    expect(hits('이 제품은 돋보일 수 있을 것입니다.', '일반', 'A-25')).toHaveLength(1);
  });

  it('사실 문장에서는 짚지 않는다', () => {
    expect(hits('제품이 상을 받았습니다.', '일반', 'A-25')).toEqual([]);
    expect(hits('이 글자가 눈에 띕니다.', '일반', 'A-25')).toEqual([]);
  });
});
