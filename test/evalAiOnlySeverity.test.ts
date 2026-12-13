import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const hitsOf = (text: string, genre: Genre, ruleId: string) =>
  analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => [span.ruleId, span.severity, span.tier, span.weight]);

describe('사람 글에 안 걸린 규칙의 무게', () => {
  it('막연한 도움 주장은 한 번이면 S1으로 셈', () => {
    expect(hitsOf('새 상담 창구가 시민에게 도움이 된다.', '보고서', 'E-1')).toEqual([['E-1', 'S1', undefined, 6]]);
  });

  it('갈래는 바꿈 티어가 아니라 강한 티어로 한 번에 4점 셈', () => {
    expect(hitsOf('이야기는 크게 두 갈래로 나뉜다.', '보고서', 'INJ-09')).toEqual([['INJ-09', undefined, 'strong', 4]]);
  });

  it('버팀목은 바꿈 티어가 아니라 강한 티어로 한 번에 4점 셈', () => {
    expect(hitsOf('그는 국가 경제의 버팀목이다.', '보고서', 'X-15')).toEqual([['X-15', undefined, 'strong', 4]]);
  });
});
