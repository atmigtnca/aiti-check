import { describe, expect, it } from 'vitest';
import { ignoreCost } from '../src/engine/ignoreCost';
import type { Score } from '../src/engine/score';
import type { Span } from '../src/engine/types';

const span = (ruleId: string): Span => ({
  ruleId,
  source: 'pattern',
  name: `${ruleId} 이름`,
  text: '가',
  weight: 2,
  prescription: '',
  start: 0,
  end: 1,
});

const score = (per100: number, grade: Score['grade']): Score => ({ total: per100, per100, grade });

describe('무시한 지적을 되살릴 때의 비용', () => {
  it('무시한 지적이 없으면 비용을 만들지 않는다', () => {
    const spans = [span('A-3')];
    expect(ignoreCost({ spans, score: score(20, '높음') }, { spans, score: score(20, '높음') })).toBeNull();
  });

  it('무시한 수, 되살릴 걸린 곳 수, 되살린 점수와 늘어나는 점수를 낸다', () => {
    const countedSpans = [span('C-1')];
    const allSpans = [span('A-3'), span('C-1')];
    const cost = ignoreCost({ spans: countedSpans, score: score(10, '보통') }, { spans: allSpans, score: score(30, '높음') });
    expect(cost).toEqual({ ignoredCount: 1, restoredHits: 2, restoredScore: score(30, '높음'), gain: 20 });
  });

  it('모두 무시한 글이면 걸린 곳 전부와 원래 점수를 되살린다', () => {
    const allSpans = [span('A-3'), span('B-1')];
    const cost = ignoreCost({ spans: [], score: score(0, '낮음') }, { spans: allSpans, score: score(37.5, '높음') });
    expect(cost).toMatchObject({ ignoredCount: 2, restoredHits: 2, gain: 37.5 });
  });

  it('소수 점수 차이는 두 자리까지만 남긴다', () => {
    const cost = ignoreCost(
      { spans: [span('C-1')], score: score(33.33, '높음') },
      { spans: [span('A-3'), span('C-1')], score: score(66.67, '높음') },
    );
    expect(cost?.gain).toBe(33.34);
  });

  it('받은 배열과 점수를 바꾸지 않는다', () => {
    const countedSpans = [span('C-1')];
    const allSpans = [span('A-3'), span('C-1')];
    const countedScore = score(10, '보통');
    ignoreCost({ spans: countedSpans, score: countedScore }, { spans: allSpans, score: score(30, '높음') });
    expect(countedSpans).toHaveLength(1);
    expect(allSpans).toHaveLength(2);
    expect(countedScore).toEqual({ total: 10, per100: 10, grade: '보통' });
  });
});
