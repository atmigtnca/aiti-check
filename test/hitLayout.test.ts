import { describe, expect, it } from 'vitest';
import type { Span } from '../src/engine/types';
import { hitSegments } from '../src/ui/hitLayout';

function span(ruleId: string, start: number, end: number, weight = 10): Span {
  return {
    ruleId,
    start,
    end,
    weight,
    source: 'pattern',
    name: ruleId,
    text: `[${start}:${end}]`,
    prescription: '',
  };
}

describe('형광펜 구간 나누기', () => {
  it('겹치지 않는 지적은 그대로 두 구간으로 그린다', () => {
    const a = span('A-1', 0, 4);
    const b = span('B-1', 6, 9);
    expect(hitSegments([a, b], 0, 20)).toEqual([
      { span: a, start: 0, end: 4, covers: [a] },
      { span: b, start: 6, end: 9, covers: [b] },
    ]);
  });

  it('부분이 겹치면 겹친 곳은 무거운 규칙으로 그리고 양쪽 규칙을 함께 적는다', () => {
    const light = span('A-1', 0, 10, 3);
    const heavy = span('B-1', 5, 15, 9);
    const segments = hitSegments([light, heavy], 0, 30);
    expect(segments.map((segment) => [segment.span.ruleId, segment.start, segment.end])).toEqual([
      ['A-1', 0, 5],
      ['B-1', 5, 15],
    ]);
    expect(segments[1].covers.map((covered) => covered.ruleId).sort()).toEqual(['A-1', 'B-1']);
  });

  it('같은 구간에 두 규칙이 걸리면 무거운 쪽 하나로 그린다', () => {
    const light = span('A-1', 0, 10, 2);
    const heavy = span('C-1', 0, 10, 7);
    const segments = hitSegments([light, heavy], 0, 10);
    expect(segments).toHaveLength(1);
    expect(segments[0].span).toBe(heavy);
    expect(segments[0].covers).toEqual([light, heavy]);
  });

  it('무게가 같으면 시작이 이른 규칙이 겹친 곳을 차지한다', () => {
    const first = span('A-1', 0, 10, 5);
    const second = span('B-1', 5, 15, 5);
    expect(hitSegments([first, second], 0, 15).map((segment) => [segment.span.ruleId, segment.start, segment.end])).toEqual([
      ['A-1', 0, 10],
      ['B-1', 10, 15],
    ]);
  });

  it('문장 밖으로 나간 지적은 문장 안으로 자른다', () => {
    const wide = span('A-1', 5, 25);
    expect(hitSegments([wide], 10, 20)).toEqual([{ span: wide, start: 10, end: 20, covers: [wide] }]);
    expect(hitSegments([span('B-1', 0, 5)], 10, 20)).toEqual([]);
    expect(hitSegments([], 0, 10)).toEqual([]);
  });

  it('나눈 구간은 지적한 글자를 하나도 빠뜨리지 않고 순서대로 덮는다', () => {
    const spans = [span('A-1', 2, 9, 4), span('B-1', 5, 12, 8), span('C-1', 7, 21, 6), span('D-1', 15, 16, 1)];
    const segments = hitSegments(spans, 0, 30);
    let cursor = 0;
    for (const segment of segments) {
      expect(segment.start).toBeGreaterThanOrEqual(cursor);
      expect(segment.end).toBeGreaterThan(segment.start);
      cursor = Math.max(cursor, segment.end);
    }
    for (const target of spans) {
      for (let index = target.start; index < target.end; index += 1) {
        expect(segments.some((segment) => segment.start <= index && index < segment.end)).toBe(true);
      }
    }
  });
});
