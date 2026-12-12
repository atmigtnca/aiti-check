import { describe, expect, it } from 'vitest';
import { hiddenSpans, ignoringRule, visibleResult } from '../src/engine/ignored';
import { analyze } from '../src/engine/pipeline';
import { draftOf } from '../src/history/draft';
import { spanKey } from '../src/prompt/promptBuilder';

describe('무시한 지적을 뺀 셈', () => {
  it('무시한 지적만 빼고 점수·등급·걸린 곳 수를 다시 센다', () => {
    const result = analyze('결론적으로 좋다.', '일반');
    expect(result.spans).toHaveLength(1);
    const adjusted = visibleResult(result, new Set([spanKey(result.spans[0])]));
    expect(adjusted.spans).toHaveLength(0);
    expect(adjusted.score).toEqual({ total: 0, per100: 0, grade: '낮음' });
    expect(adjusted.text).toBe(result.text);
    expect(adjusted.doc).toBe(result.doc);
  });

  it('무시한 것이 없으면 계산도 복사도 하지 않고 같은 결과를 돌려준다', () => {
    const result = analyze('결론적으로 좋다.', '일반');
    expect(visibleResult(result, new Set())).toBe(result);
    expect(visibleResult(result, new Set(['없는 규칙:0:1']))).toBe(result);
  });

  it('일부만 무시하면 남은 지적으로만 점수를 다시 매긴다', () => {
    const result = analyze('이 문제에 있어 중요하다. 설계에 있어서 핵심이다.', '일반');
    expect(result.spans.length).toBeGreaterThan(1);
    const ignored = new Set([spanKey(result.spans[0])]);
    const adjusted = visibleResult(result, ignored);
    expect(adjusted.spans).toHaveLength(result.spans.length - 1);
    expect(adjusted.spans.some((span) => spanKey(span) === spanKey(result.spans[0]))).toBe(false);
    expect(adjusted.score.total).toBe(result.score.total - result.spans[0].weight);
    expect(adjusted.score.per100).toBeLessThan(result.score.per100);
  });

  it('무시한 지적을 모아 보여 주고, 무시가 없으면 빈 목록이다', () => {
    const result = analyze('결론적으로 좋다.', '일반');
    expect(hiddenSpans(result, new Set())).toEqual([]);
    expect(hiddenSpans(result, new Set(['없는 규칙:0:1']))).toEqual([]);
    const ignored = new Set([spanKey(result.spans[0])]);
    const hidden = hiddenSpans(result, ignored);
    expect(hidden).toHaveLength(1);
    expect(hidden[0].ruleId).toBe(result.spans[0].ruleId);
    expect(hidden[0].text).toBe('결론적으로');
  });

  it('한 규칙의 지적을 한 번에 무시하고, 다른 규칙은 그대로 둔다', () => {
    const result = analyze('이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다.');
    const before = new Set([spanKey(result.spans.find((span) => span.ruleId === 'WEB-079')!)]);
    const next = ignoringRule(before, result.spans, 'A-3');
    expect(before.size).toBe(1);
    expect(next.size).toBe(1 + result.spans.filter((span) => span.ruleId === 'A-3').length);
    for (const span of result.spans) {
      if (span.ruleId === 'A-3') expect(next.has(spanKey(span))).toBe(true);
    }
    expect(next.has(spanKey(result.spans.find((span) => span.ruleId === 'WEB-079')!))).toBe(true);
  });

  it('저장하는 기록의 점수·건수·상위 항목도 무시한 지적을 뺀다', () => {
    const result = analyze('이 문제에 있어 중요하다. 설계에 있어서 핵심이다.', '일반');
    const adjusted = visibleResult(result, new Set([spanKey(result.spans[0])]));
    const draft = draftOf(adjusted, adjusted.text);
    expect(draft.hitCount).toBe(result.spans.length - 1);
    expect(draft.score).toBe(adjusted.score.per100);
    expect(draft.grade).toBe(adjusted.score.grade);
    expect(draft.topHits.length).toBeLessThanOrEqual(adjusted.spans.length);
  });
});
