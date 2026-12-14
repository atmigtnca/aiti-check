import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, genre: '일반' | '보고서', ruleId: string): string[] {
  return analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('명확해질 수 있을 것입니다 같은 미래 가능형도 A-22로 짚음', () => {
  it('"전망이 명확해질 수 있을 것입니다"를 짚는다', () => {
    expect(hits('전망이 명확해질 수 있을 것입니다.', '일반', 'A-22')).toHaveLength(1);
  });

  it('"결과가 분명해 보일 수 있을 겁니다"와 "판단은 명확해 보일 수 있을 거예요"를 짚는다', () => {
    expect(hits('결과가 분명해 보일 수 있을 겁니다.', '일반', 'A-22')).toHaveLength(1);
    expect(hits('판단은 명확해 보일 수 있을 거예요.', '일반', 'A-22')).toHaveLength(1);
    expect(hits('절차는 분명해질 수 있을 것이다.', '일반', 'A-22')).toHaveLength(1);
    expect(hits('기준은 명확하게 보일 수 있을 것입니다.', '일반', 'A-22')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('전망이 명확해질 수 있습니다.', '일반', 'A-22')).toHaveLength(1);
    expect(hits('결과가 분명해 보일 수 있습니다.', '일반', 'A-22')).toHaveLength(1);
    expect(hits('전망이 명확해질 것입니다.', '일반', 'A-22')).toHaveLength(1);
  });

  it('부정 문장은 짚지 않는다', () => {
    expect(hits('전망이 명확해질 수 없을 것입니다.', '일반', 'A-22')).toEqual([]);
  });
});
