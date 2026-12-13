import { describe, expect, it } from 'vitest';
import {
  type ComparisonRound,
  describeRoundTrend,
  formatDelta,
  formatRate,
  roundTrend,
} from '../src/history/rounds';

function roundOf(afterScore: number): ComparisonRound {
  return {
    id: `r${afterScore}`,
    text: '고친 글입니다.',
    beforeScore: 10,
    afterScore,
    scoreDelta: 0,
    changeRate: 0,
    changeRateEstimated: false,
    changeLevel: '정상',
    improved: false,
    createdAt: 0,
  };
}

describe('회차 표기의 깨진 값 가드', () => {
  it('변경률이 유한하지 않으면 0%로 알린다', () => {
    expect(formatRate(Number.NaN, false)).toBe('0%');
    expect(formatRate(Infinity, false)).toBe('0%');
    expect(formatRate(-Infinity, true)).toBe('약 0%');
  });

  it('변경률이 범위를 벗어나면 0%와 100% 사이로 다듬는다', () => {
    expect(formatRate(-0.5, false)).toBe('0%');
    expect(formatRate(1.5, false)).toBe('100%');
    expect(formatRate(0.3333, false)).toBe('33.3%');
    expect(formatRate(1, true)).toBe('약 100%');
  });

  it('점수 변화가 유한하지 않으면 부호 없는 0으로 알린다', () => {
    expect(formatDelta(Number.NaN)).toBe('0');
    expect(formatDelta(Infinity)).toBe('0');
    expect(formatDelta(-Infinity)).toBe('0');
    expect(formatDelta(0.5)).toBe('+0.5');
    expect(formatDelta(-1.25)).toBe('-1.25');
  });

  it('점수가 유한하지 않은 회차는 0점으로 세어 추세를 구한다', () => {
    const trend = roundTrend([roundOf(Number.NaN), roundOf(5)]);
    expect(trend).toMatchObject({ firstScore: 0, latestScore: 5, delta: 5, direction: '악화', bestIndex: 1, bestScore: 0 });
    expect(trend?.steps).toEqual([{ round: 2, delta: 5 }]);
  });

  it('점수가 모두 유한하지 않으면 정체로 알린다', () => {
    const trend = roundTrend([roundOf(Infinity), roundOf(Number.NaN)]);
    expect(trend).toMatchObject({ firstScore: 0, latestScore: 0, delta: 0, direction: '정체', bestScore: 0 });
    expect(describeRoundTrend(trend!)).toBe('회차 2개 · 1회차와 마지막이 모두 0점입니다');
  });

  it('한 회차의 점수가 유한하지 않으면 0점으로 알린다', () => {
    const trend = roundTrend([roundOf(Number.NaN)]);
    expect(describeRoundTrend(trend!)).toBe('회차 1개 · 1회차 0점');
  });
});
