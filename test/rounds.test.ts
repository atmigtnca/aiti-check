import { describe, expect, it } from 'vitest';
import { compare } from '../src/compare/engineCompare';
import {
  type ComparisonRound,
  describeRoundTrend,
  formatDelta,
  formatRate,
  fromStoredRound,
  normalizeRoundDraft,
  RoundValidationError,
  roundDraftOf,
  roundTrend,
} from '../src/history/rounds';
import { roundRemaining } from '../src/history/recordAnalysis';

function messageOf(action: () => unknown): string {
  try {
    action();
  } catch (error) {
    return error instanceof RoundValidationError ? error.message : '';
  }
  return '';
}

describe('2차 비교 회차', () => {
  it('비교 결과의 점수·변경률·판정·개선 여부를 회차 초안으로 옮긴다', () => {
    const before = '이 문제에 있어 중요하다. 설계에 있어서 핵심이다.';
    const after = '이 문제에서 중요하다. 설계에서 핵심이다.';
    const comparison = compare(before, after, '일반');
    const round = roundDraftOf(comparison, after);
    expect(round.text).toBe(after);
    expect(round.beforeScore).toBe(comparison.before.score.per100);
    expect(round.afterScore).toBe(comparison.after.score.per100);
    expect(round.scoreDelta).toBe(comparison.scoreDelta);
    expect(round.changeRate).toBe(comparison.changeRate);
    expect(round.changeRateEstimated).toBe(comparison.changeRateEstimated);
    expect(round.changeLevel).toBe(comparison.changeLevel);
    expect(round.improved).toBe(comparison.improved);
  });

  it('빈 고친 글과 20,000자를 넘는 글을 거절한다', () => {
    const draft = roundDraftOf(compare('원문이다.', '고친 글이다.'), '고친 글이다.');
    expect(messageOf(() => normalizeRoundDraft({ ...draft, text: '   ' }))).toContain('비어 있습니다');
    expect(messageOf(() => normalizeRoundDraft({ ...draft, text: '가'.repeat(20_001) }))).toContain('20,000자까지');
  });

  it('알 수 없는 판정을 거절한다', () => {
    const draft = roundDraftOf(compare('원문이다.', '고친 글이다.'), '고친 글이다.');
    expect(messageOf(() => normalizeRoundDraft({ ...draft, changeLevel: '모름' as never }))).toContain('판정이 올바르지 않습니다');
  });

  it('저장 값을 읽을 때 빠진 필드는 기본값으로 채운다', () => {
    const round = fromStoredRound('r1', { text: '고친 글', beforeScore: 3, changeLevel: '모름', changeRate: 0.2 });
    expect(round.changeLevel).toBe('정상');
    expect(round.afterScore).toBe(0);
    expect(round.changeRateEstimated).toBe(false);
    expect(round.improved).toBe(false);
  });

  it('점수 차이와 변경률을 읽기 좋은 문자열로 만든다', () => {
    expect(formatDelta(-1.25)).toBe('-1.25');
    expect(formatDelta(0.5)).toBe('+0.5');
    expect(formatDelta(0)).toBe('0');
    expect(formatRate(0.3333, false)).toBe('33.3%');
    expect(formatRate(0.3333, true)).toBe('약 33.3%');
  });
});

function roundOf(afterScore: number, options: { improved?: boolean; text?: string } = {}): ComparisonRound {
  return {
    id: `${afterScore}`,
    text: options.text ?? '고친 글이다.',
    beforeScore: 0,
    afterScore,
    scoreDelta: afterScore,
    changeRate: 0,
    changeRateEstimated: false,
    changeLevel: '정상',
    improved: options.improved ?? false,
    createdAt: 0,
  };
}

describe('회차 추세', () => {
  it('회차가 없으면 추세도 없다', () => {
    expect(roundTrend([])).toBeNull();
  });

  it('한 회차만 있으면 그 점수만 알린다', () => {
    const trend = roundTrend([roundOf(74.2)])!;
    expect(trend.count).toBe(1);
    expect(trend.direction).toBe('정체');
    expect(trend.bestIndex).toBe(1);
    expect(describeRoundTrend(trend)).toBe('회차 1개 · 1회차 74.2점');
  });

  it('점수가 내려가면 개선으로 보고 가장 낮은 회차를 짚는다', () => {
    const trend = roundTrend([roundOf(60), roundOf(55.5, { improved: true }), roundOf(48.25, { improved: true })])!;
    expect(trend.delta).toBe(-11.75);
    expect(trend.direction).toBe('개선');
    expect(trend.bestIndex).toBe(3);
    expect(trend.bestScore).toBe(48.25);
    expect(trend.improvedCount).toBe(2);
    expect(describeRoundTrend(trend)).toBe('회차 3개 · 1회차 60점에서 마지막 48.25점으로 11.75점 줄었습니다');
  });

  it('점수가 올라가면 악화로 보고 늘어난 점수를 적는다', () => {
    const trend = roundTrend([roundOf(48.2), roundOf(60)])!;
    expect(trend.delta).toBe(11.8);
    expect(trend.direction).toBe('악화');
    expect(trend.bestIndex).toBe(1);
    expect(describeRoundTrend(trend)).toBe('회차 2개 · 1회차 48.2점에서 마지막 60점으로 11.8점 늘었습니다');
  });

  it('앞뒤 점수가 같으면 정체로 본다', () => {
    const trend = roundTrend([roundOf(60), roundOf(60)])!;
    expect(trend.direction).toBe('정체');
    expect(describeRoundTrend(trend)).toBe('회차 2개 · 1회차와 마지막이 모두 60점입니다');
  });

  it('중간에 올랐다가 돌아온 회차는 인접 변화를 함께 알린다', () => {
    const trend = roundTrend([roundOf(40), roundOf(70), roundOf(40)])!;
    expect(trend.direction).toBe('정체');
    expect(trend.steps).toEqual([
      { round: 2, delta: 30 },
      { round: 3, delta: -30 },
    ]);
    expect(describeRoundTrend(trend)).toBe('회차 3개 · 1회차와 마지막이 모두 40점입니다 · 회차별 변화 2회차 +30점 · 3회차 -30점');
  });

  it('점수가 줄었는데 마지막 회차에 늘면 인접 변화를 함께 알린다', () => {
    const trend = roundTrend([roundOf(60), roundOf(40), roundOf(50)])!;
    expect(trend.direction).toBe('개선');
    expect(trend.steps).toEqual([
      { round: 2, delta: -20 },
      { round: 3, delta: 10 },
    ]);
    expect(describeRoundTrend(trend)).toBe('회차 3개 · 1회차 60점에서 마지막 50점으로 10점 줄었습니다 · 회차별 변화 2회차 -20점 · 3회차 +10점');
  });

  it('점수가 늘었는데 마지막 회차에 줄면 인접 변화를 함께 알린다', () => {
    const trend = roundTrend([roundOf(50), roundOf(70), roundOf(60)])!;
    expect(trend.direction).toBe('악화');
    expect(describeRoundTrend(trend)).toBe('회차 3개 · 1회차 50점에서 마지막 60점으로 10점 늘었습니다 · 회차별 변화 2회차 +20점 · 3회차 -10점');
  });

  it('한 방향으로만 움직인 회차는 인접 변화를 붙이지 않는다', () => {
    const flat = roundTrend([roundOf(60), roundOf(60), roundOf(50)])!;
    expect(flat.steps).toEqual([
      { round: 2, delta: 0 },
      { round: 3, delta: -10 },
    ]);
    expect(describeRoundTrend(flat)).toBe('회차 3개 · 1회차 60점에서 마지막 50점으로 10점 줄었습니다');
    const single = roundTrend([roundOf(74.2)])!;
    expect(single.steps).toEqual([]);
  });

  it('마지막 회차에 지금 규칙으로 남은 곳을 센다', () => {
    const repeated = '이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다.';
    const remaining = roundRemaining(repeated, '일반');
    expect(remaining.hitCount).toBeGreaterThanOrEqual(3);
    expect(remaining.ruleIds[0]).toBe('A-3');
    expect(roundRemaining(repeated, '일반', [], 1).ruleIds).toHaveLength(1);
    expect(roundRemaining('비용을 줄였다. 속도도 높였다.', '일반').hitCount).toBe(0);
  });

  it('문서 경고만 남은 회차도 남은 곳으로 센다', () => {
    const sameEnding = roundRemaining(
      '그는 집에 갔다. 그녀는 학교에 갔다. 아이는 공원에 갔다. 우리는 시장에 갔다.',
      '일반',
    );
    expect(sameEnding.hitCount).toBe(1);
    expect(sameEnding.warningCount).toBe(1);
    expect(sameEnding.warningIds).toEqual(['M-SAME-ENDING']);
    expect(sameEnding.ruleIds).toEqual([]);
    const duty = roundRemaining('회의는 오늘 끝내야 한다.\n\n보고서는 내일 제출해야 한다. 관련 자료와 일정표는 어제 이미 공유했고 회의실 예약도 마쳤다.\n\n자료는 먼저 정리해야 한다.', '일반');
    expect(duty.hitCount).toBe(1);
    expect(duty.warningIds).toEqual(['M-DUTY-ENDING']);
  });

  it('지적과 문서 경고를 합쳐 세고 경고 종류도 모은다', () => {
    const remaining = roundRemaining('이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다.', '일반');
    expect(remaining.hitCount).toBe(7);
    expect(remaining.warningCount).toBe(1);
    expect(remaining.warningIds).toEqual(['M-ABSTRACT-ASSERTION']);
    expect(remaining.ruleIds[0]).toBe('A-3');
  });

  it('경고 종류도 상한을 지키되 경고 수는 전부 센다', () => {
    const combined =
      '그는 집에 갔다. 그녀는 학교에 갔다. 아이는 공원에 갔다. 우리는 시장에 갔다.\n\n회의는 오늘 끝내야 한다.\n\n보고서는 내일 제출해야 한다.';
    const limited = roundRemaining(combined, '일반', [], 1);
    expect(limited.warningCount).toBe(3);
    expect(limited.hitCount).toBe(3);
    expect(limited.warningIds).toHaveLength(1);
  });
});
