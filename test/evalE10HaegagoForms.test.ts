import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

function thrice(sentence: string): string {
  return [sentence, sentence, sentence].join(' ');
}

describe('증가해 가고 있다 같은 진행형도 E-10으로 짚음', () => {
  it('"문의 건수는 증가해 가고 있다"를 짚는다', () => {
    expect(hits(thrice('문의 건수는 증가해 가고 있다.'), 'E-10')).toHaveLength(3);
  });

  it('"상승해 가고 있습니다"와 "확대해 가고 있다"를 짚는다', () => {
    expect(hits(thrice('이용자 수는 상승해 가고 있습니다.'), 'E-10')).toHaveLength(3);
    expect(hits(thrice('지원 규모는 확대해 가고 있다.'), 'E-10')).toHaveLength(3);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits(thrice('문의 건수는 증가하고 있다.'), 'E-10')).toHaveLength(3);
  });

  it('숫자가 있는 문장과 관형절은 짚지 않는다', () => {
    expect(hits(thrice('문의 건수는 12% 증가해 가고 있다.'), 'E-10')).toEqual([]);
    expect(hits('증가해 가는 과정은 길었다.', 'E-10')).toEqual([]);
  });
});
