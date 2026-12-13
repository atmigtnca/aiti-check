import { describe, expect, it } from 'vitest';
import { MAX_MEMO_LENGTH, MAX_TEXT_LENGTH, MAX_TITLE_LENGTH, normalizeDraft } from '../src/history/checkModel';
import { ROUND_TEXT_MAX, normalizeRoundDraft, type RoundDraft } from '../src/history/rounds';
import { saveFieldProblem } from '../src/history/saveFields';

const EMOJI = '😀';

const draft = {
  genre: '일반' as const,
  text: '원문 첫 문장입니다.',
  score: 0,
  grade: '낮음' as const,
  hitCount: 0,
  topHits: [],
};

const round = (text: string): RoundDraft => ({
  text,
  beforeScore: 1,
  afterScore: 0,
  scoreDelta: -1,
  changeRate: 0,
  changeRateEstimated: false,
  changeLevel: '정상',
  improved: true,
});

describe('저장 길이 제한을 글자 수로 센다', () => {
  it('이모지 메모 500자는 저장하고 501자는 거절한다', () => {
    expect(normalizeDraft({ ...draft, memo: EMOJI.repeat(MAX_MEMO_LENGTH) }).memo).toHaveLength(MAX_MEMO_LENGTH * 2);
    expect(() => normalizeDraft({ ...draft, memo: EMOJI.repeat(MAX_MEMO_LENGTH + 1) })).toThrow(
      `메모는 ${MAX_MEMO_LENGTH}자까지 쓸 수 있습니다.`,
    );
  });

  it('이모지 원문 20,000자는 저장한다', () => {
    expect(normalizeDraft({ ...draft, text: EMOJI.repeat(MAX_TEXT_LENGTH) }).text).toHaveLength(MAX_TEXT_LENGTH * 2);
    expect(() => normalizeDraft({ ...draft, text: EMOJI.repeat(MAX_TEXT_LENGTH + 1) })).toThrow('20,000자를 넘어');
  });

  it('저장 전 검사가 제목과 메모를 같은 글자 수로 센다', () => {
    expect(saveFieldProblem(EMOJI.repeat(MAX_TITLE_LENGTH), '')).toBeNull();
    expect(saveFieldProblem(EMOJI.repeat(MAX_TITLE_LENGTH + 1), '')).toBe('title');
    expect(saveFieldProblem('', EMOJI.repeat(MAX_MEMO_LENGTH))).toBeNull();
    expect(saveFieldProblem('', EMOJI.repeat(MAX_MEMO_LENGTH + 1))).toBe('memo');
  });

  it('회차 고친 글도 같은 글자 수로 센다', () => {
    expect(normalizeRoundDraft(round(EMOJI.repeat(ROUND_TEXT_MAX))).text).toHaveLength(ROUND_TEXT_MAX * 2);
    expect(() => normalizeRoundDraft(round(EMOJI.repeat(ROUND_TEXT_MAX + 1)))).toThrow('20,000자까지');
  });
});
