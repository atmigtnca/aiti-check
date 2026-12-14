import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, genre: '일반' | '보고서', ruleId: string): string[] {
  return analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('문제점은 여전히 존재하고 있습니다 같은 진행형도 D-12로 짚음', () => {
  it('"문제점은 여전히 존재하고 있습니다"를 짚는다', () => {
    expect(hits('문제점은 여전히 존재하고 있습니다.', '일반', 'D-12')).toHaveLength(1);
  });

  it('"과제는 여전히 존재하고 있습니다"와 "한계는 여전히 존재하고 있다"를 짚는다', () => {
    expect(hits('과제는 여전히 존재하고 있습니다.', '일반', 'D-12')).toHaveLength(1);
    expect(hits('한계는 여전히 존재하고 있다.', '보고서', 'D-12')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('문제점은 여전히 존재합니다.', '일반', 'D-12')).toHaveLength(1);
    expect(hits('과제는 남아 있습니다.', '일반', 'D-12')).toHaveLength(1);
  });

  it('물리 존재 문장과 부정 문장은 짚지 않는다', () => {
    expect(hits('이 균열은 벽에 존재하고 있습니다.', '보고서', 'D-12')).toEqual([]);
    expect(hits('문제점은 존재하고 있지 않습니다.', '일반', 'D-12')).toEqual([]);
  });
});
