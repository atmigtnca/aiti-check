import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, genre: '일반' | '보고서' | '메일', ruleId: string): string[] {
  return analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('더는 선택지가 아닙니다 같은 더는형도 A-33으로 짚음', () => {
  it('"더는 선택지가 아닙니다"를 짚는다', () => {
    expect(hits('더는 선택지가 아닙니다.', '일반', 'A-33')).toHaveLength(1);
  });

  it('"더는 선택이 아닙니다"와 "더는 선택이 아니다"를 짚는다', () => {
    expect(hits('더는 선택이 아닙니다.', '일반', 'A-33')).toHaveLength(1);
    expect(hits('더는 선택이 아니다.', '일반', 'A-33')).toHaveLength(1);
  });

  it('"이제는 선택지가 아닙니다"를 짚는다', () => {
    expect(hits('이제는 선택지가 아닙니다.', '일반', 'A-33')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('더 이상 선택지가 아닙니다.', '일반', 'A-33')).toHaveLength(1);
    expect(hits('더 이상 선택이 아닌 필수입니다.', '일반', 'A-33')).toEqual([]);
  });

  it('선택 강조 틀이 아닌 문장에서는 짚지 않는다', () => {
    expect(hits('더는 선택지를 고르지 않았습니다.', '일반', 'A-33')).toEqual([]);
    expect(hits('선택이 아닙니다.', '일반', 'A-33')).toEqual([]);
  });
});
