import { describe, expect, it } from 'vitest';
import type { CheckSummary } from '../src/history/checkModel';
import { sortChecks } from '../src/history/sortChecks';

function summary(id: string, title: string, score: number, createdAt: number, hitCount = 0): CheckSummary {
  return { id, title, memo: '', genre: '일반', score, grade: '보통', hitCount, topHits: [], archived: false, createdAt };
}

const records = [
  summary('a', '보고서 초안', 2.4, 300),
  summary('b', '논문 서론', 0.8, 200),
  summary('c', '메일 회신', 2.4, 100),
];

describe('기록 정렬', () => {
  it('최신순은 만든 시각이 늦은 기록부터 둔다', () => {
    expect(sortChecks(records, 'newest').map((r) => r.id)).toEqual(['a', 'b', 'c']);
  });

  it('점수 높은 순은 점수가 같으면 최신 기록을 먼저 둔다', () => {
    expect(sortChecks(records, 'score').map((r) => r.id)).toEqual(['a', 'c', 'b']);
  });

  it('지적 많은 순은 걸린 곳이 많은 기록부터 두고, 같으면 최신 기록을 먼저 둔다', () => {
    const hits = [
      summary('a', '보고서 초안', 2.4, 300, 7),
      summary('b', '논문 서론', 0.8, 200, 2),
      summary('c', '메일 회신', 2.4, 100, 7),
      summary('d', '짧은 메모', 3.6, 400, 0),
    ];
    expect(sortChecks(hits, 'hits').map((r) => r.id)).toEqual(['a', 'c', 'b', 'd']);
  });

  it('제목순은 한국어 제목을 비교하고, 같으면 최신 기록을 먼저 둔다', () => {
    const titled = [summary('x', '나중 글', 1, 100), summary('y', '가장 글', 1, 50), summary('z', '가장 글', 1, 150)];
    expect(sortChecks(titled, 'title').map((r) => r.id)).toEqual(['z', 'y', 'x']);
  });

  it('숫자가 아닌 점수·걸린 곳 수·만든 시각은 0으로 다듬어 끝으로 둔다', () => {
    const broken = [
      summary('a', '정상 글', 10, 100, 3),
      summary('b', '깨진 글', Number.NaN, Number.NaN, Number.NaN),
      summary('c', '낮은 글', 1, 900, 1),
      summary('d', '무한 글', Number.POSITIVE_INFINITY, 800, Number.POSITIVE_INFINITY),
    ];
    expect(sortChecks(broken, 'score').map((r) => r.id)).toEqual(['a', 'c', 'd', 'b']);
    expect(sortChecks(broken, 'hits').map((r) => r.id)).toEqual(['a', 'c', 'd', 'b']);
    expect(sortChecks(broken, 'newest').map((r) => r.id)).toEqual(['c', 'd', 'a', 'b']);
  });

  it('문자열이 아닌 제목은 빈 제목으로 보고 정렬이 멈추지 않는다', () => {
    const titled = [
      { ...summary('a', '가 글', 1, 100), title: undefined as unknown as string },
      summary('b', '나 글', 1, 200),
    ];
    expect(sortChecks(titled, 'title').map((r) => r.id)).toEqual(['a', 'b']);
  });

  it('원래 목록은 바꾸지 않는다', () => {
    const before = records.map((r) => r.id);
    sortChecks(records, 'score');
    expect(records.map((r) => r.id)).toEqual(before);
  });
});
