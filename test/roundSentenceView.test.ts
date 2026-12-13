import { describe, expect, it } from 'vitest';
import { roundSentenceView } from '../src/history/roundSentenceView';

describe('회차 문장 비교', () => {
  it('원문과 같은 회차는 달라진 문장이 없다고 알린다', () => {
    const text = '첫 문장이다. 둘째 문장이다. 셋째 문장이다.';
    const view = roundSentenceView(text, text);
    expect(view.total).toBe(0);
    expect(view.rows).toEqual([]);
    expect(view.summary).toContain('바뀐 문장 0개');
    expect(view.summary).toContain('그대로 3개');
  });

  it('바뀐 문장의 원문과 고친 글, 변경률을 나란히 준다', () => {
    const original = '이 문제에 있어 중요하다. 설계는 단순하다.';
    const revised = '이 문제에서 중요하다. 설계는 단순하다.';
    const view = roundSentenceView(original, revised);
    expect(view.total).toBe(1);
    expect(view.rows[0]).toMatchObject({
      index: 1,
      kind: '바뀜',
      before: '이 문제에 있어 중요하다.',
      after: '이 문제에서 중요하다.',
    });
    expect(view.rows[0]?.label).toMatch(/^변경률 \d+%$/);
    expect(view.summary).toContain('그대로 1개');
  });

  it('고친 글에서 빠진 문장과 새로 생긴 문장을 구분한다', () => {
    const original = '첫 문장이다. 빠질 문장이다. 남는 문장이다.';
    const revised = '첫 문장이다. 남는 문장이다. 새 문장이다.';
    const view = roundSentenceView(original, revised);
    const removed = view.rows.filter((row) => row.kind === '지움');
    const added = view.rows.filter((row) => row.kind === '더함');
    expect(removed.map((row) => row.before)).toEqual(['빠질 문장이다.']);
    expect(removed[0]?.after).toBe('');
    expect(added.map((row) => row.after)).toEqual(['새 문장이다.']);
    expect(added[0]?.before).toBe('');
    expect(added[0]?.label).toBe('고친 글에 새로 생김');
    expect(view.summary).toContain('빠진 문장 1개');
    expect(view.summary).toContain('새 문장 1개');
  });

  it('앞에 새 문장이 끼면 바뀐 문장의 원문과 고친 글 번호를 따로 준다', () => {
    const view = roundSentenceView(
      '첫째 문장이다. 둘째 문장이다. 셋째 문장이다.',
      '새로 끼운 문장이다. 첫째 문장이다. 둘째 문장을 고쳤다. 셋째 문장이다.',
    );
    const added = view.rows.find((row) => row.kind === '더함');
    const changed = view.rows.find((row) => row.kind === '바뀜');
    expect(added).toMatchObject({ beforeNumber: null, afterNumber: 1 });
    expect(changed).toMatchObject({ beforeNumber: 2, afterNumber: 3 });
    expect(changed?.index).toBe(3);
  });

  it('앞 문장이 빠지면 바뀐 문장의 고친 글 번호가 원문 번호보다 앞선다', () => {
    const view = roundSentenceView(
      '첫째 문장이다. 둘째 문장이다. 셋째 문장이다. 넷째 문장이다.',
      '둘째 문장이다. 셋째 문장을 고쳤다. 넷째 문장이다.',
    );
    expect(view.rows.find((row) => row.kind === '지움')).toMatchObject({ beforeNumber: 1, afterNumber: null });
    expect(view.rows.find((row) => row.kind === '바뀜')).toMatchObject({ beforeNumber: 3, afterNumber: 2 });
  });

  it('두 문장이 하나로 합쳐지면 합친 뒤의 바뀐 문장 번호를 건너뛴다', () => {
    const view = roundSentenceView(
      '설계는 단순하다. 유지도 쉽다. 배포는 빠르다. 문서는 짧다.',
      '설계는 단순하고 유지도 쉽다. 배포는 빠르다. 문서는 매우 짧다.',
    );
    const merged = view.rows.find((row) => row.before.includes('설계는 단순하다.'));
    expect(merged).toMatchObject({ beforeNumber: 1, afterNumber: 1 });
    expect(view.rows.find((row) => row.before.includes('문서는 짧다.'))).toMatchObject({ beforeNumber: 4, afterNumber: 3 });
  });

  it('두 문장이 합쳐진 행은 원문 두 문장 번호를 모두 준다', () => {
    const view = roundSentenceView(
      '설계는 매우 단순하고 직관적이다. 유지 관리도 쉽고 비용도 적게 든다. 배포는 빠르다.',
      '설계는 매우 단순하고 직관적이며 유지 관리도 쉽고 비용도 적게 든다. 배포는 빠르다.',
    );
    const merged = view.rows.find((row) => row.before.includes('직관적이다.'));
    expect(merged).toMatchObject({ beforeNumber: 1, beforeNumbers: [1, 2], afterNumber: 1, afterNumbers: [1] });
  });

  it('한 문장이 둘로 나뉜 행은 고친 글 두 문장 번호를 모두 준다', () => {
    const view = roundSentenceView(
      '설계는 매우 단순하고 직관적이며 유지 관리도 쉽고 비용도 적게 든다. 배포는 빠르다.',
      '설계는 매우 단순하고 직관적이다. 유지 관리도 쉽고 비용도 적게 든다. 배포는 빠르다.',
    );
    const split = view.rows.find((row) => row.after.includes('직관적이다.'));
    expect(split).toMatchObject({ beforeNumber: 1, beforeNumbers: [1], afterNumber: 1, afterNumbers: [1, 2] });
  });

  it('긴 글에서 한 문장만 바뀌어도 그 문장만 짚는다', () => {
    const sentences = Array.from({ length: 900 }, (_, index) => `문장 번호 ${index}은 그대로 남는다.`);
    const original = sentences.join(' ');
    const revised = sentences.map((sentence, index) => (index === 450 ? '가운데 문장만 고쳤다.' : sentence)).join(' ');
    const view = roundSentenceView(original, revised);
    expect(view.total).toBe(1);
    expect(view.rows[0]?.after).toBe('가운데 문장만 고쳤다.');
  });

  it('코드 블록 줄은 문장으로 세지 않고 본문 문장 번호만 준다', () => {
    const view = roundSentenceView(
      '첫 문장입니다.\n\n```\n코드입니다\n```\n\n둘째 문장입니다. 셋째 문장입니다.',
      '첫 문장입니다.\n\n```\n코드입니다\n```\n\n달라진 둘째 문장입니다. 셋째 문장입니다.',
    );
    expect(view.summary).toBe('바뀐 문장 1개 · 그대로 2개');
    expect(view.rows).toHaveLength(1);
    expect(view.rows[0]).toMatchObject({ beforeNumber: 2, afterNumber: 2 });
    expect(view.rows[0]?.before).toContain('둘째 문장입니다.');
  });

  it('글이 문자열이 아니면 빈 글로 보고 비교한다', () => {
    const added = roundSentenceView(null as unknown as string, '새로 생긴 문장이다.');
    expect(added.total).toBe(1);
    expect(added.rows[0]).toMatchObject({ kind: '더함', afterNumber: 1 });
    const numeric = roundSentenceView('남는 문장이다.', 42 as unknown as string);
    expect(numeric.rows[0]).toMatchObject({ kind: '지움', beforeNumber: 1 });
    const empty = roundSentenceView(undefined as unknown as string, undefined as unknown as string);
    expect(empty.total).toBe(0);
    expect(empty.summary).toBe('바뀐 문장 0개 · 그대로 0개');
  });

  it('코드 블록 안만 바뀌면 바뀐 행이 없다', () => {
    const view = roundSentenceView(
      '첫 문장입니다. 둘째 문장입니다.\n\n```\n코드입니다\n```',
      '첫 문장입니다. 둘째 문장입니다.\n\n```\n달라진 코드입니다\n```',
    );
    expect(view.total).toBe(0);
    expect(view.summary).toBe('바뀐 문장 0개 · 그대로 2개');
  });
});
