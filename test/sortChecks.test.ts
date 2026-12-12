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

  it('원래 목록은 바꾸지 않는다', () => {
    const before = records.map((r) => r.id);
    sortChecks(records, 'score');
    expect(records.map((r) => r.id)).toEqual(before);
  });
});
