import { describe, expect, it } from 'vitest';
import {
  type RoundDraft,
  normalizeRoundDraft,
} from '../src/history/rounds';
import { roundRemaining } from '../src/history/recordAnalysis';

const draftOf = (patch: Partial<RoundDraft>): RoundDraft => ({
  text: '고친 글입니다.',
  beforeScore: 10,
  afterScore: 5,
  scoreDelta: -5,
  changeRate: 0.2,
  changeRateEstimated: false,
  changeLevel: '정상',
  improved: true,
  ...patch,
});

const remainingText = '혁신적인 기술로 문제를 해결해야 합니다. 이를 통해 더 나은 결과를 얻을 수 있으며, 이것은 매우 중요한 과제입니다.';

describe('회차 초안 정규화의 깨진 값 가드', () => {
  it('점수와 점수 변화가 유한하지 않으면 0으로 저장한다', () => {
    expect(normalizeRoundDraft(draftOf({ beforeScore: Number.NaN, afterScore: Infinity, scoreDelta: Number.NaN }))).toMatchObject({
      beforeScore: 0,
      afterScore: 0,
      scoreDelta: 0,
    });
  });

  it('변경률은 0과 1 사이로 다듬고 표시 판정은 참일 때만 참으로 남긴다', () => {
    expect(normalizeRoundDraft(draftOf({ changeRate: 2 })).changeRate).toBe(1);
    expect(normalizeRoundDraft(draftOf({ changeRate: -0.5 })).changeRate).toBe(0);
    expect(normalizeRoundDraft(draftOf({ changeRate: Number.NaN })).changeRate).toBe(0);
    const coerced = normalizeRoundDraft(draftOf({
      changeRateEstimated: '약' as unknown as boolean,
      improved: 1 as unknown as boolean,
    }));
    expect(coerced.changeRateEstimated).toBe(false);
    expect(coerced.improved).toBe(false);
  });

  it('정상 값은 그대로 저장한다', () => {
    expect(normalizeRoundDraft(draftOf({}))).toEqual(draftOf({}));
  });
});

describe('회차 남은 곳 목록 개수의 깨진 값 가드', () => {
  it('개수가 음수이면 빈 목록을 돌려준다', () => {
    expect(roundRemaining(remainingText, '일반', [], -1).ruleIds).toEqual([]);
    expect(roundRemaining(remainingText, '일반', [], -1).warningIds).toEqual([]);
  });

  it('개수가 유한하지 않거나 소수이면 0개 또는 정수 개수만큼만 돌려준다', () => {
    expect(roundRemaining(remainingText, '일반', [], Number.NaN).ruleIds).toEqual([]);
    expect(roundRemaining(remainingText, '일반', [], 0).ruleIds).toEqual([]);
    expect(roundRemaining(remainingText, '일반', [], 1.9).ruleIds).toEqual(['E-6']);
    expect(roundRemaining(remainingText, '일반', [], 10).ruleIds).toEqual(['E-6', 'E-7']);
  });
});
