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

  it('숫자가 아닌 점수와 걸린 곳 수는 0으로 세어 평균이 깨지지 않게 한다', () => {
    const stats = recordStats([record(Number.NaN, Number.NaN), record(Number.POSITIVE_INFINITY, -2), record(10, 3)]);
    expect(stats?.averageScore).toBe(3.3);
    expect(stats?.bestScore).toBe(10);
    expect(stats?.worstScore).toBe(0);
    expect(stats?.totalHits).toBe(3);
    expect(stats?.genres).toEqual([{ genre: '일반', count: 3, averageScore: 3.3 }]);
  });

  it('알 수 없는 등급은 등급 분포에 새 열을 만들지 않고 건수는 센다', () => {
    const broken = { ...record(10, 1), grade: '없는등급' as CheckSummary['grade'] };
    const stats = recordStats([record(20, 2), broken]);
    expect(stats?.count).toBe(2);
    expect(stats?.grades).toEqual({ 낮음: 0, 보통: 1, 높음: 0 });
    expect(Object.keys(stats?.grades ?? {})).toEqual(['낮음', '보통', '높음']);
  });
});
