import { describe, expect, it } from 'vitest';
import {
  type CheckRecord,
  CheckValidationError,
  DEFAULT_TITLE_LENGTH,
  MAX_MEMO_LENGTH,
  MAX_TEXT_LENGTH,
  COPY_SUFFIX,
  MAX_TITLE_LENGTH,
  UNTITLED,
  defaultTitle,
  duplicateDraft,
  formatDay,
  fromStored,
  normalizeDraft,
  normalizeEdit,
  summarize,
  summaryOf,
  toStored,
} from '../src/history/checkModel';
import { draftOf, topHitsOf } from '../src/history/draft';
import { analyze } from '../src/engine/pipeline';

function record(overrides: Partial<CheckRecord> = {}): CheckRecord {
  return {
    id: 'abc',
    title: '표본 기록',
    memo: '메모',
    genre: '논문',
    text: '본 연구는 매우 중요한 결과를 보여 준다.',
    score: 2.5,
    grade: '보통',
    hitCount: 1,
    topHits: [{ ruleId: 'A-2', label: '이중 수식', sentence: 1 }],
    archived: false,
    createdAt: 1_700_000_000_000,
    updatedAt: 1_700_000_100_000,
    ...overrides,
  };
}

describe('제목 기본값', () => {
  it('짧은 원문은 앞뒤 공백을 버리고 그대로 쓴다', () => {
    expect(defaultTitle('  짧은 글  ')).toBe('짧은 글');
  });

  it('긴 원문은 앞 30자만 쓴다', () => {
    const title = defaultTitle('가'.repeat(40));
    expect(title).toBe('가'.repeat(DEFAULT_TITLE_LENGTH));
    expect([...title]).toHaveLength(30);
  });

  it('공백뿐인 원문은 빈 제목 대신 안내 문구를 쓴다', () => {
    expect(defaultTitle('   \n  ')).toBe(UNTITLED);
  });
});

describe('길이 검사', () => {
  it('20,000자 원문은 저장할 수 있다', () => {
    const draft = normalizeDraft({ genre: '일반', text: '가'.repeat(MAX_TEXT_LENGTH), score: 0, grade: '낮음', hitCount: 0, topHits: [] });
    expect(draft.text).toHaveLength(MAX_TEXT_LENGTH);
  });

  it('20,000자를 넘는 원문은 이유를 담아 거절한다', () => {
    const run = () => normalizeDraft({ genre: '일반', text: '가'.repeat(MAX_TEXT_LENGTH + 1), score: 0, grade: '낮음', hitCount: 0, topHits: [] });
    expect(run).toThrow(CheckValidationError);
    expect(run).toThrow('원문이 20,000자를 넘어 저장할 수 없습니다.');
  });

  it('빈 원문은 거절한다', () => {
    expect(() => normalizeDraft({ genre: '일반', text: '', score: 0, grade: '낮음', hitCount: 0, topHits: [] })).toThrow('원문이 비어 있어 저장할 수 없습니다.');
  });

  it('제목은 1~80자다', () => {
    const base = { genre: '일반' as const, text: '본문', score: 0, grade: '낮음' as const, hitCount: 0, topHits: [] };
    expect(normalizeDraft({ ...base, title: '가'.repeat(MAX_TITLE_LENGTH) }).title).toHaveLength(MAX_TITLE_LENGTH);
    expect(() => normalizeDraft({ ...base, title: '   ' })).toThrow('제목을 입력해 주세요.');
    expect(() => normalizeDraft({ ...base, title: '가'.repeat(MAX_TITLE_LENGTH + 1) })).toThrow(`제목은 ${MAX_TITLE_LENGTH}자까지 쓸 수 있습니다.`);
  });

  it('메모는 500자까지다', () => {
    const base = { genre: '일반' as const, text: '본문', score: 0, grade: '낮음' as const, hitCount: 0, topHits: [] };
    expect(normalizeDraft({ ...base, memo: '가'.repeat(MAX_MEMO_LENGTH) }).memo).toHaveLength(MAX_MEMO_LENGTH);
    expect(() => normalizeDraft({ ...base, memo: '가'.repeat(MAX_MEMO_LENGTH + 1) })).toThrow(`메모는 ${MAX_MEMO_LENGTH}자까지 쓸 수 있습니다.`);
  });

  it('수정 값도 같은 길이 규칙을 따른다', () => {
    expect(normalizeEdit({ title: '  새 제목  ', memo: '메모' })).toEqual({ title: '새 제목', memo: '메모' });
    expect(() => normalizeEdit({ title: '', memo: '' })).toThrow('제목을 입력해 주세요.');
    expect(() => normalizeEdit({ title: '제목', memo: '가'.repeat(MAX_MEMO_LENGTH + 1) })).toThrow('메모는 500자까지 쓸 수 있습니다.');
  });
});

describe('저장 데이터와 화면 모델 변환', () => {
  it('왕복해도 값이 그대로다', () => {
    const source = record();
    expect(fromStored(source.id, toStored(source))).toEqual(source);
  });

  it('빠진 선택 값은 기본값으로 채운다', () => {
    const restored = fromStored('x', { text: '본문만 있는 기록' });
    expect(restored.title).toBe('본문만 있는 기록');
    expect(restored.memo).toBe('');
    expect(restored.genre).toBe('일반');
    expect(restored.grade).toBe('보통');
    expect(restored.topHits).toEqual([]);
    expect(restored.archived).toBe(false);
    expect(restored.createdAt).toBe(0);
  });

  it('저장 형식이 아니면 거절한다', () => {
    expect(() => fromStored('x', null)).toThrow('기록 형식이 올바르지 않습니다.');
    expect(() => fromStored('x', { title: '원문 없음' })).toThrow('원문이 비어 있어 저장할 수 없습니다.');
  });

  it('목록 요약은 원문 없이 화면에 필요한 값만 담는다', () => {
    expect(summaryOf(record())).toEqual({
      id: 'abc',
      title: '표본 기록',
      memo: '메모',
      genre: '논문',
      score: 2.5,
      grade: '보통',
      hitCount: 1,
      topHits: [{ ruleId: 'A-2', label: '이중 수식', sentence: 1 }],
      archived: false,
      createdAt: 1_700_000_000_000,
    });
    expect(summarize('id1', 42, { title: '제목', genre: '메일', score: 1, grade: '낮음', hitCount: 2 })).toEqual({
      id: 'id1',
      title: '제목',
      memo: '',
      genre: '메일',
      score: 1,
      grade: '낮음',
      hitCount: 2,
      topHits: [],
      archived: false,
      createdAt: 42,
    });
    expect(summarize('id2', 0, { title: '제목', hitCount: -3 }).hitCount).toBe(0);
    expect(summarize('id3', 0, { title: '제목' }).hitCount).toBe(0);
    expect(summarize('id4', 0, { title: '제목', archived: true }).archived).toBe(true);
    expect(summarize('id5', 0, { title: '제목', archived: '네' }).archived).toBe(false);
  });

  it('복제본은 원문·점수·장르·상위 항목을 그대로 담고 제목에 복사 표시를 붙인다', () => {
    const source = record({ topHits: [{ ruleId: 'A-2', label: '이중 수식', sentence: 1 }] });
    const copy = duplicateDraft(source);
    expect(copy.title ?? '').toBe(`표본 기록${COPY_SUFFIX}`);
    expect(copy.memo).toBe(source.memo);
    expect(copy.genre).toBe(source.genre);
    expect(copy.text).toBe(source.text);
    expect(copy.score).toBe(source.score);
    expect(copy.grade).toBe(source.grade);
    expect(copy.hitCount).toBe(source.hitCount);
    expect(copy.topHits).toEqual(source.topHits);
    expect(copy.topHits).not.toBe(source.topHits);
  });

  it('제목이 80자여도 복사 표시를 붙인 제목은 80자 안에 들어간다', () => {
    const copy = duplicateDraft(record({ title: '가'.repeat(MAX_TITLE_LENGTH) }));
    const title = copy.title ?? '';
    expect([...title].length).toBe(MAX_TITLE_LENGTH);
    expect(title.endsWith(COPY_SUFFIX)).toBe(true);
  });
});

describe('검사 결과 저장 값', () => {
  it('점수·건수·장르를 결과에서 가져오고 원문은 넘긴 글 그대로다', () => {
    const text = '본 연구는 매우 중요한 결과를 보여 준다. 또한, 이를 통해 알 수 있다.';
    const result = analyze(text, '보고서');
    const draft = draftOf(result, text);
    expect(draft.genre).toBe('보고서');
    expect(draft.text).toBe(text);
    expect(draft.score).toBe(result.score.per100);
    expect(draft.grade).toBe(result.score.grade);
    expect(draft.hitCount).toBe(result.spans.length);
    expect(draft.topHits).toHaveLength(Math.min(result.spans.length, 9));
  });

  it('걸린 항목이 10개를 넘어도 저장할 상위 항목은 9개다', () => {
    const text = Array.from(
      { length: 12 },
      () => '인공지능 기술은 우리 사회에 매우 중요한 영향을 미치고 있다. 결론적으로 다양한 분야에서 혁신을 이끌어내고 있으며, 이는 앞으로도 지속될 것으로 보인다.',
    ).join(' ');
    const result = analyze(text, '보고서');
    expect(result.spans.length).toBeGreaterThan(10);
    const fields = normalizeDraft(draftOf(result, text));
    expect(fields.topHits).toHaveLength(9);
  });

  it('걸린 항목은 무게가 큰 것부터 최대 9개다', () => {
    const result = analyze('본 연구는 매우 중요한 결과를 보여 준다.', '일반');
    const hits = topHitsOf(result);
    expect(hits.length).toBeLessThanOrEqual(9);
    const weights = [...result.spans].sort((a, b) => b.weight - a.weight || a.start - b.start).slice(0, 9);
    expect(hits.map((hit) => hit.ruleId)).toEqual(weights.map((span) => span.ruleId));
    for (const hit of hits) {
      expect(hit.sentence).toBeGreaterThan(0);
      expect(hit.label.length).toBeGreaterThan(0);
    }
  });
});

describe('날짜 표시', () => {
  it('연·월·일만 보여 주고 값이 없으면 빈 문자열이다', () => {
    expect(formatDay(0)).toBe('');
    expect(formatDay(new Date(2026, 11, 12).getTime())).toBe('2026. 12. 12.');
  });
});
