import { describe, expect, it } from 'vitest';
import { MAX_MEMO_LENGTH, MAX_TITLE_LENGTH, type CheckDraft } from '../src/history/checkModel';
import { saveFieldMessage, saveFieldProblem, withSaveFields } from '../src/history/saveFields';

const draft: CheckDraft = {
  genre: '일반',
  text: '원문 첫 문장입니다. 원문 둘째 문장입니다.',
  title: '원문 첫 문장입니다. 원문 둘째',
  score: 8,
  grade: '낮음',
  hitCount: 1,
  topHits: [],
};

describe('저장 제목·메모', () => {
  it('제목을 비우거나 공백만 적으면 원문 앞부분 제목을 그대로 쓴다', () => {
    expect(withSaveFields(draft, '', '메모').title).toBe(draft.title);
    expect(withSaveFields(draft, '   ', '메모').title).toBe(draft.title);
  });

  it('적은 제목은 앞뒤 공백을 지워 저장한다', () => {
    expect(withSaveFields(draft, '  고친 글 제목  ', '메모').title).toBe('고친 글 제목');
  });

  it('메모는 적은 대로 저장하고 비우면 빈 값으로 둔다', () => {
    expect(withSaveFields(draft, '', '비교 저장 메모').memo).toBe('비교 저장 메모');
    expect(withSaveFields(draft, '', '').memo).toBe('');
  });

  it('제목이 한도를 넘으면 제목 문제로 알리고 메모 문제는 보지 않는다', () => {
    expect(saveFieldProblem('가'.repeat(MAX_TITLE_LENGTH), '')).toBeNull();
    expect(saveFieldProblem('가'.repeat(MAX_TITLE_LENGTH + 1), '나'.repeat(MAX_MEMO_LENGTH + 1))).toBe('title');
    expect(saveFieldMessage('title')).toBe(`제목은 ${MAX_TITLE_LENGTH}자까지 쓸 수 있습니다.`);
  });

  it('제목은 앞뒤 공백을 지운 뒤로 세어 한도 안이면 막지 않는다', () => {
    const padded = `${'가'.repeat(MAX_TITLE_LENGTH - 1)}  `;
    expect(saveFieldProblem(padded, '')).toBeNull();
    expect(withSaveFields(draft, padded, '').title).toBe('가'.repeat(MAX_TITLE_LENGTH - 1));
    expect(saveFieldProblem(' '.repeat(MAX_TITLE_LENGTH + 1), '')).toBeNull();
    expect(withSaveFields(draft, ' '.repeat(MAX_TITLE_LENGTH + 1), '').title).toBe(draft.title);
    expect(saveFieldProblem(`${'😀'.repeat(MAX_TITLE_LENGTH)} `, '')).toBeNull();
  });

  it('공백을 지워도 긴 제목은 여전히 제목 문제로 알린다', () => {
    expect(saveFieldProblem(`  ${'가'.repeat(MAX_TITLE_LENGTH + 1)}  `, '')).toBe('title');
  });

  it('메모는 적은 그대로 저장하므로 공백 포함으로 센다', () => {
    expect(saveFieldProblem('', `${'나'.repeat(MAX_MEMO_LENGTH - 1)}  `)).toBe('memo');
  });

  it('메모가 한도를 넘으면 메모 문제로 알린다', () => {
    expect(saveFieldProblem('', '나'.repeat(MAX_MEMO_LENGTH))).toBeNull();
    expect(saveFieldProblem('', '나'.repeat(MAX_MEMO_LENGTH + 1))).toBe('memo');
    expect(saveFieldMessage('memo')).toBe(`메모는 ${MAX_MEMO_LENGTH}자까지 쓸 수 있습니다.`);
  });

  it('제목이나 메모가 문자열이 아니면 빈 값으로 보고 메모로는 새지 않는다', () => {
    expect(saveFieldProblem(null as unknown as string, '')).toBeNull();
    expect(saveFieldProblem('제목', 42 as unknown as string)).toBeNull();
    expect(withSaveFields(draft, 42 as unknown as string, null as unknown as string)).toEqual({
      ...draft,
      memo: '',
    });
  });

  it('길이 안이면 문제가 없고 안내 문구도 없다', () => {
    expect(saveFieldProblem('제목', '메모')).toBeNull();
    expect(saveFieldMessage(null)).toBeNull();
  });
});
