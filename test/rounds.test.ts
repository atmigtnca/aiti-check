import { describe, expect, it } from 'vitest';
import { compare } from '../src/compare/compare';
import {
  formatDelta,
  formatRate,
  fromStoredRound,
  normalizeRoundDraft,
  RoundValidationError,
  roundDraftOf,
} from '../src/history/rounds';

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
