import { describe, expect, it } from 'vitest';
import type { CheckSummary } from '../src/history/checkModel';
import { recordStats } from '../src/history/recordStats';

function record(score: number, hitCount: number, grade: CheckSummary['grade'] = '보통'): CheckSummary {
  return {
    id: String(score),
    title: '기록',
    memo: '',
    genre: '일반',
    score,
    grade,
    hitCount,
    topHits: [],
    archived: false,
    createdAt: 0,
  };
}

describe('내 기록 요약', () => {
  it('평균·최고·최저·걸린 곳 합계와 등급 분포를 센다', () => {
    const stats = recordStats([record(10, 2, '낮음'), record(25, 7, '높음'), record(16, 1)]);
    expect(stats).toEqual({
      count: 3,
      averageScore: 17,
      bestScore: 25,
      worstScore: 10,
      totalHits: 10,
      grades: { 낮음: 1, 보통: 1, 높음: 1 },
    });
  });

  it('평균은 소수 첫째 자리까지 남긴다', () => {
    expect(recordStats([record(10, 0), record(25, 0)])?.averageScore).toBe(17.5);
  });

  it('빈 목록은 요약이 없다', () => {
    expect(recordStats([])).toBeNull();
  });
});
