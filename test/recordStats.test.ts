import { describe, expect, it } from 'vitest';
import type { CheckSummary } from '../src/history/checkModel';
import { recordStats } from '../src/history/recordStats';

function record(score: number, hitCount: number, grade: CheckSummary['grade'] = '보통', genre: CheckSummary['genre'] = '일반'): CheckSummary {
  return {
    id: String(score),
    title: '기록',
    memo: '',
    genre,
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
      genres: [{ genre: '일반', count: 3, averageScore: 17 }],
    });
  });

  it('평균은 소수 첫째 자리까지 남긴다', () => {
    expect(recordStats([record(10, 0), record(25, 0)])?.averageScore).toBe(17.5);
  });

  it('장르별 개수와 평균 점수를 많은 장르부터 센다', () => {
    const stats = recordStats([
      record(10, 0, '보통', '보고서'),
      record(20, 0, '보통', '일반'),
      record(30, 0, '보통', '일반'),
      record(40, 0, '보통', '보고서'),
      record(76, 0, '보통', '일반'),
    ]);
    expect(stats?.genres).toEqual([
      { genre: '일반', count: 3, averageScore: 42 },
      { genre: '보고서', count: 2, averageScore: 25 },
    ]);
  });

  it('같은 개수의 장르는 이름순으로 두고 평균은 소수 첫째 자리까지 남긴다', () => {
    const stats = recordStats([record(10, 0, '보통', '논문'), record(25, 0, '보통', '보고서')]);
    expect(stats?.genres).toEqual([
      { genre: '논문', count: 1, averageScore: 10 },
      { genre: '보고서', count: 1, averageScore: 25 },
    ]);
  });

  it('빈 목록은 요약이 없다', () => {
    expect(recordStats([])).toBeNull();
  });
});
