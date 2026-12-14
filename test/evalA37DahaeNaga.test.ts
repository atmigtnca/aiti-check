import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, genre: '일반' | '보고서', ruleId: string): string[] {
  return analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('책임을 다해 나가겠습니다 같은 해 나가형도 A-37로 짚음', () => {
  it('"기관은 국민께 책임을 다해 나가겠습니다"를 짚는다', () => {
    expect(hits('기관은 국민께 책임을 다해 나가겠습니다.', '보고서', 'A-37')).toHaveLength(1);
  });

  it('"맡은 소임을 다해 나가겠습니다"와 "끝까지 책무를 다해 나갈 것입니다"를 짚는다', () => {
    expect(hits('맡은 소임을 다해 나가겠습니다.', '일반', 'A-37')).toHaveLength(1);
    expect(hits('끝까지 책무를 다해 나갈 것입니다.', '일반', 'A-37')).toHaveLength(1);
  });

  it('"책임을 다해 나갈 수 있을 것입니다"와 "책임을 다해 나가고 있습니다"를 짚는다', () => {
    expect(hits('기관은 책임을 다해 나갈 수 있을 것입니다.', '보고서', 'A-37')).toHaveLength(1);
    expect(hits('기관은 책임을 다해 나가고 있습니다.', '보고서', 'A-37')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('국민 여러분께 책임을 다하겠습니다.', '보고서', 'A-37')).toHaveLength(1);
    expect(hits('기관은 국민께 책임을 다할 것입니다.', '보고서', 'A-37')).toHaveLength(1);
  });

  it('인용·보고형과 부정 문장은 짚지 않는다', () => {
    expect(hits('소임을 다하겠다는 각오를 회의에서 밝혔다.', '일반', 'A-37')).toEqual([]);
    expect(hits('기관은 책임을 다하지 않겠습니다.', '보고서', 'A-37')).toEqual([]);
  });
});
