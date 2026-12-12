import { describe, expect, it } from 'vitest';
import { remainingRules, remainingSpans } from '../src/compare/remaining';
import { analyze } from '../src/engine/pipeline';

describe('비교 뒤 고친 글에 남은 AI 티', () => {
  it('규칙별로 세어 많은 순서로, 같으면 규칙 ID 순서로 늘어놓는다', () => {
    const result = analyze('이 문제에 있어 중요하다. 결론적으로 설계에 있어서 핵심이다. 또한, 운영에 있어 필요하다.', '일반');
    const remaining = remainingRules(result);
    expect(remaining.length).toBeGreaterThan(0);
    expect(remaining.reduce((n, rule) => n + rule.count, 0)).toBe(result.spans.length);
    for (let i = 1; i < remaining.length; i++) {
      const prev = remaining[i - 1];
      const cur = remaining[i];
      expect(prev.count > cur.count || (prev.count === cur.count && prev.ruleId < cur.ruleId)).toBe(true);
    }
  });

  it('걸린 곳이 없으면 빈 목록이다', () => {
    const result = analyze('오늘은 비가 온다.', '일반');
    expect(remainingRules(result)).toEqual([]);
    expect(remainingSpans(result)).toEqual([]);
  });

  it('걸린 구간을 글에서 나온 순서로 준다', () => {
    const result = analyze('이 문제에 있어 중요하다. 결론적으로 설계에 있어서 핵심이다.', '일반');
    const spans = remainingSpans(result);
    expect(spans.length).toBeGreaterThan(1);
    for (let i = 1; i < spans.length; i++) expect(spans[i - 1].start).toBeLessThanOrEqual(spans[i].start);
  });
});
