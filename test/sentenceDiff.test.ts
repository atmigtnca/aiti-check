import { describe, expect, it } from 'vitest';
import { buildDocument } from '../src/engine/document';
import { describeSentenceDiff, sentenceChangeLabel, sentenceDiff } from '../src/compare/sentenceDiff';

function texts(text: string): string[] {
  return buildDocument(text)
    .sentences()
    .map((sentence) => sentence.text);
}

describe('문장별 비교', () => {
  it('같은 글은 모든 문장을 그대로로 세고 아무것도 바뀌었다고 하지 않는다', () => {
    const diff = sentenceDiff(texts('첫 문장이다. 둘째 문장이다. 셋째 문장이다.'), texts('첫 문장이다. 둘째 문장이다. 셋째 문장이다.'));
    expect(diff.pairs).toHaveLength(3);
    expect(diff.pairs.map((pair) => pair.kind)).toEqual(['같음', '같음', '같음']);
    expect(diff.sameCount).toBe(3);
    expect(diff.changedCount).toBe(0);
    expect(diff.removedCount).toBe(0);
    expect(diff.addedCount).toBe(0);
    expect(describeSentenceDiff(diff)).toBe('바뀐 문장 0개 · 그대로 3개');
  });

  it('한 문장만 고치면 그 문장만 바뀜으로 짚고 변경률을 붙인다', () => {
    const diff = sentenceDiff(texts('이 문제에 있어 중요하다. 운영은 안정적이다. 사용자는 만족한다.'), texts('이 문제에서 중요하다. 운영은 안정적이다. 사용자는 만족한다.'));
    expect(diff.changedCount).toBe(1);
    expect(diff.sameCount).toBe(2);
    const changed = diff.pairs.find((pair) => pair.kind === '바뀜')!;
    expect(changed.before).toBe('이 문제에 있어 중요하다.');
    expect(changed.after).toBe('이 문제에서 중요하다.');
    expect(changed.rate).toBeGreaterThan(0);
    expect(changed.rate).toBeLessThan(1);
    expect(sentenceChangeLabel(changed)).toMatch(/^변경률 \d+%$/);
  });

  it('문장 하나를 지우면 나머지는 그대로 두고 빠진 문장만 지움으로 센다', () => {
    const diff = sentenceDiff(texts('첫 문장이다. 둘째 문장이다. 셋째 문장이다.'), texts('첫 문장이다. 셋째 문장이다.'));
    expect(diff.removedCount).toBe(1);
    expect(diff.changedCount).toBe(0);
    expect(diff.sameCount).toBe(2);
    const removed = diff.pairs.find((pair) => pair.kind === '지움')!;
    expect(removed.before).toBe('둘째 문장이다.');
    expect(removed.after).toBe('');
    expect(sentenceChangeLabel(removed)).toBe('고친 글에서 빠짐');
  });

  it('문장 하나를 더하면 새 문장으로 세고 그대로인 문장은 건드리지 않는다', () => {
    const diff = sentenceDiff(texts('첫 문장이다. 셋째 문장이다.'), texts('첫 문장이다. 둘째 문장이다. 셋째 문장이다.'));
    expect(diff.addedCount).toBe(1);
    expect(diff.changedCount).toBe(0);
    expect(diff.sameCount).toBe(2);
    const added = diff.pairs.find((pair) => pair.kind === '더함')!;
    expect(added.before).toBe('');
    expect(added.after).toBe('둘째 문장이다.');
    expect(sentenceChangeLabel(added)).toBe('고친 글에 새로 생김');
  });

  it('한 문장을 지우고 다른 문장을 고치면 두 변화를 따로 센다', () => {
    const diff = sentenceDiff(texts('첫 문장이다. 둘째 문장이다. 셋째 문장이다.'), texts('첫 문장이다. 셋째 문장을 고쳤다.'));
    expect(diff.removedCount + diff.changedCount).toBe(2);
    expect(diff.sameCount).toBe(1);
    expect(describeSentenceDiff(diff)).toContain('빠진 문장 1개');
  });

  it('앞이 비면 모든 문장을 새 문장으로, 뒤가 비면 모든 문장을 빠진 문장으로 센다', () => {
    expect(sentenceDiff([], ['하나다.', '둘이다.']).addedCount).toBe(2);
    expect(sentenceDiff(['하나다.', '둘이다.'], []).removedCount).toBe(2);
    expect(describeSentenceDiff(sentenceDiff([], ['하나다.']))).toBe('바뀐 문장 0개 · 새 문장 1개 · 그대로 0개');
  });

  it('문장이 아주 많은 글은 자리 순서로 짝지어도 빠짐없이 세고 빠르게 끝난다', () => {
    const before = Array.from({ length: 1200 }, (_, i) => `문장 ${i + 1}번이다.`);
    const after = before.map((text) => text.replace('이다', '입니다'));
    const started = Date.now();
    const diff = sentenceDiff(before, after);
    expect(diff.pairs).toHaveLength(1200);
    expect(diff.changedCount).toBe(1200);
    expect(Date.now() - started).toBeLessThan(500);
  });

  it('엔진이 나눈 문장 텍스트를 그대로 짝지어 넘긴다', () => {
    expect(texts('첫 문장이다. 둘째 문장이다.')).toEqual(['첫 문장이다.', '둘째 문장이다.']);
  });
});
