import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

describe('이중 조사 결합의 무게', () => {
  it('학교에서의 생활은 한 번이면 S3로 셈', () => {
    const result = analyze('학교에서의 생활은 즐겁다.', '일반');
    expect(result.spans.map((span) => [span.ruleId, span.severity, span.weight])).toEqual([['A-19', 'S3', 1]]);
  });

  it('지역사회에서의 돌봄도 한 번이면 S3로 셈', () => {
    const result = analyze('지역사회에서의 돌봄이 중요하다.', '일반');
    expect(result.spans.map((span) => [span.ruleId, span.severity, span.weight])).toEqual([['A-19', 'S3', 1]]);
  });

  it('두 번 걸리면 두 번 다 S3로 셈', () => {
    const result = analyze('학교에서의 생활은 즐겁고 직장에서의 생활은 바쁘다.', '일반');
    expect(result.spans.map((span) => [span.ruleId, span.severity, span.weight])).toEqual([
      ['A-19', 'S3', 1],
      ['A-19', 'S3', 1],
    ]);
  });
});
