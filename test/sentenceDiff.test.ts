import { describe, expect, it } from 'vitest';
import { buildDocument } from '../src/engine/document';
import { describeSentenceDiff, sentenceChangeLabel, sentenceDiff, wordChangeRate } from '../src/compare/sentenceDiff';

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

  it('어절 하나만 바꾼 문장은 어절 수로 나눠 변경률을 센다', () => {
    const before = '우리는 매일 아침 공원을 천천히 걸으며 건강을 살폈다.';
    const after = '우리는 매일 아침 공원을 빠르게 걸으며 건강을 살폈다.';
    expect(wordChangeRate(before, after)).toBe(0.125);
    expect(wordChangeRate(before, before)).toBe(0);
    expect(wordChangeRate('', '')).toBe(0);
    const diff = sentenceDiff(texts(`${before} 오늘은 흐렸다.`), texts(`${after} 오늘은 흐렸다.`));
    const changed = diff.pairs.find((pair) => pair.kind === '바뀜')!;
    expect(sentenceChangeLabel(changed)).toBe('변경률 13%');
  });

  it('두 문장을 하나로 합치면 빠진 문장·새 문장이 아니라 바뀐 문장 하나로 짚는다', () => {
    const diff = sentenceDiff(
      texts('그는 매일 아침 공원을 산책했다. 비가 오는 날에는 우산을 썼다.'),
      texts('그는 매일 아침 공원을 산책했고, 비가 오는 날에는 우산을 썼다.'),
    );
    expect(diff.changedCount).toBe(1);
    expect(diff.removedCount).toBe(0);
    expect(diff.addedCount).toBe(0);
    const merged = diff.pairs[0];
    expect(merged.kind).toBe('바뀜');
    expect(merged.fold).toEqual({ kind: '합침', count: 2 });
    expect(merged.before).toBe('그는 매일 아침 공원을 산책했다. 비가 오는 날에는 우산을 썼다.');
    expect(merged.rate).toBeLessThan(0.5);
    expect(sentenceChangeLabel(merged)).toBe('변경률 10% · 원문 문장 2개를 하나로 합친 것으로 봄');
  });

  it('한 문장을 둘로 나누면 한 짝으로 짚고 나눈 것으로 적는다', () => {
    const diff = sentenceDiff(
      texts('그는 공원을 산책했다. 비가 오는 날에는 우산을 썼다.'),
      texts('그는 공원을 산책했다. 비가 오는 날에는 우산을 썼다. 그리고 집에 일찍 돌아갔다.'),
    );
    expect(diff.changedCount + diff.addedCount).toBe(1);
    const split = sentenceDiff(
      texts('그는 공원을 산책했고 비가 오는 날에는 우산을 썼다.'),
      texts('그는 공원을 산책했다. 비가 오는 날에는 우산을 썼다.'),
    );
    expect(split.changedCount).toBe(1);
    expect(split.removedCount).toBe(0);
    expect(split.addedCount).toBe(0);
    expect(split.pairs[0].fold).toEqual({ kind: '나눔', count: 2 });
    expect(sentenceChangeLabel(split.pairs[0])).toBe('변경률 13% · 한 문장이 2개로 나뉜 것으로 봄');
  });

  it('여러 문장을 지우고 다른 여러 문장을 넣으면 합침으로 묶지 않는다', () => {
    const diff = sentenceDiff(
      texts('첫 문장이다. 둘째 문장이다. 셋째 문장이다.'),
      texts('완전히 다른 문장이다. 정말 새 문장이다.'),
    );
    expect(diff.changedCount).toBe(2);
    expect(diff.removedCount).toBe(1);
    expect(diff.pairs.every((pair) => pair.fold === undefined)).toBe(true);
  });

  it('앞이 비면 모든 문장을 새 문장으로, 뒤가 비면 모든 문장을 빠진 문장으로 센다', () => {
    expect(sentenceDiff([], ['하나다.', '둘이다.']).addedCount).toBe(2);
    expect(sentenceDiff(['하나다.', '둘이다.'], []).removedCount).toBe(2);
    expect(describeSentenceDiff(sentenceDiff([], ['하나다.']))).toBe('바뀐 문장 0개 · 새 문장 1개 · 그대로 0개');
  });

  it('문장이 아주 많은 글에서 모든 문장을 고쳐도 빠짐없이 세고 빠르게 끝난다', () => {
    const before = Array.from({ length: 1200 }, (_, i) => `문장 ${i + 1}번이다.`);
    const after = before.map((text) => text.replace('이다', '입니다'));
    const started = Date.now();
    const diff = sentenceDiff(before, after);
    expect(diff.pairs).toHaveLength(1200);
    expect(diff.changedCount).toBe(1200);
    expect(Date.now() - started).toBeLessThan(500);
  });

  it('문장이 아주 많은 글 맨 앞에 문장이 늘어도 나머지는 그대로로 센다', () => {
    const before = Array.from({ length: 1200 }, (_, i) => `문장 ${i + 1}번이다.`);
    const added = Array.from({ length: 30 }, (_, i) => `새 문장 ${i + 1}번이다.`);
    const after = [...added, ...before];
    const started = Date.now();
    const diff = sentenceDiff(before, after);
    expect(diff.sameCount).toBe(1200);
    expect(diff.addedCount).toBe(30);
    expect(diff.changedCount).toBe(0);
    expect(diff.removedCount).toBe(0);
    expect(Date.now() - started).toBeLessThan(500);
  });

  it('문장이 아주 많은 글 중간이 지워지고 한 문장이 고쳐져도 나머지는 그대로로 센다', () => {
    const before = Array.from({ length: 1200 }, (_, i) => `문장 ${i + 1}번이다.`);
    const after = before
      .filter((_, i) => i < 500 || i >= 525)
      .map((text, i) => (i === 10 ? text.replace('이다', '입니다') : text));
    const diff = sentenceDiff(before, after);
    expect(diff.sameCount).toBe(1174);
    expect(diff.removedCount).toBe(25);
    expect(diff.changedCount).toBe(1);
    expect(diff.addedCount).toBe(0);
  });

  it('같은 문장이 번갈아 나오는 아주 긴 글 맨 앞에 문장이 늘어도 그대로로 센다', () => {
    const before = Array.from({ length: 1200 }, (_, i) => (i % 2 === 0 ? '그는 고개를 끄덕였다.' : '그녀는 미소를 지었다.'));
    const added = Array.from({ length: 30 }, (_, i) => `새 문장 ${i + 1}번이다.`);
    const after = [...added, ...before];
    const started = Date.now();
    const diff = sentenceDiff(before, after);
    expect(diff.sameCount).toBe(1200);
    expect(diff.addedCount).toBe(30);
    expect(diff.changedCount).toBe(0);
    expect(diff.removedCount).toBe(0);
    expect(Date.now() - started).toBeLessThan(500);
  });

  it('같은 문장이 번갈아 나오는 아주 긴 글 중간에 문장이 끼어도 나머지는 그대로로 센다', () => {
    const before = Array.from({ length: 1200 }, (_, i) => (i % 2 === 0 ? '그는 고개를 끄덕였다.' : '그녀는 미소를 지었다.'));
    const added = Array.from({ length: 30 }, (_, i) => `새 문장 ${i + 1}번이다.`);
    const after = [...before.slice(0, 600), ...added, ...before.slice(600)];
    const diff = sentenceDiff(before, after);
    expect(diff.sameCount).toBe(1200);
    expect(diff.addedCount).toBe(30);
    expect(diff.changedCount).toBe(0);
    expect(diff.removedCount).toBe(0);
  });

  it('같은 문장이 번갈아 나오는 아주 긴 글 맨 앞에 두 문장 복사본이 늘어도 그대로로 센다', () => {
    const before = Array.from({ length: 1200 }, (_, i) => (i % 2 === 0 ? '그는 고개를 끄덕였다.' : '그녀는 미소를 지었다.'));
    const after = ['그는 고개를 끄덕였다.', '그녀는 미소를 지었다.', '그는 고개를 끄덕였다.', ...before];
    const started = Date.now();
    const diff = sentenceDiff(before, after);
    expect(diff.sameCount).toBe(1200);
    expect(diff.addedCount).toBe(3);
    expect(diff.changedCount).toBe(0);
    expect(diff.removedCount).toBe(0);
    expect(Date.now() - started).toBeLessThan(500);
  });

  it('같은 문장이 번갈아 나오는 아주 긴 글 맨 앞 두 문장 복사본이 지워져도 그대로로 센다', () => {
    const before = ['그는 고개를 끄덕였다.', '그녀는 미소를 지었다.', '그는 고개를 끄덕였다.', ...Array.from({ length: 1200 }, (_, i) => (i % 2 === 0 ? '그는 고개를 끄덕였다.' : '그녀는 미소를 지었다.'))];
    const after = before.slice(3);
    const diff = sentenceDiff(before, after);
    expect(diff.sameCount).toBe(1200);
    expect(diff.removedCount).toBe(3);
    expect(diff.changedCount).toBe(0);
    expect(diff.addedCount).toBe(0);
  });

  it('모든 문장이 조금씩 바뀐 글에 문장이 끼어도 비슷한 문장끼리 짝을 맞춰 새로 생긴 문장을 따로 센다', () => {
    const before = Array.from({ length: 10 }, (_, i) => `${i + 1}번째 문장은 핵심 표현을 쓴다`);
    const after = Array.from({ length: 10 }, (_, i) => `${i + 1}번째 문장은 새로운 표현을 쓴다`);
    after.splice(3, 0, '전혀 다른 새 문장이 여기에 들어간다');
    const diff = sentenceDiff(before, after);
    expect(diff.changedCount).toBe(10);
    expect(diff.addedCount).toBe(1);
    expect(diff.removedCount).toBe(0);
    expect(diff.pairs.filter((pair) => pair.kind === '바뀜').every((pair) => pair.before.split(' ')[0] === pair.after.split(' ')[0])).toBe(true);
    expect(diff.pairs.filter((pair) => pair.kind === '바뀜').every((pair) => pair.rate === 0.2)).toBe(true);
    expect(diff.pairs[3].kind).toBe('더함');
  });

  it('모든 문장이 조금씩 바뀐 글에서 문장 하나가 지워져도 비슷한 문장끼리 짝을 맞추고 빠진 문장만 센다', () => {
    const before = Array.from({ length: 10 }, (_, i) => `${i + 1}번째 문장은 핵심 표현을 쓴다`);
    const after = Array.from({ length: 10 }, (_, i) => `${i + 1}번째 문장은 새로운 표현을 쓴다`);
    after.splice(3, 1);
    const diff = sentenceDiff(before, after);
    expect(diff.changedCount).toBe(9);
    expect(diff.removedCount).toBe(1);
    expect(diff.addedCount).toBe(0);
    expect(diff.pairs.filter((pair) => pair.kind === '바뀜').every((pair) => pair.before.split(' ')[0] === pair.after.split(' ')[0])).toBe(true);
    expect(diff.pairs[3].kind).toBe('지움');
    expect(diff.pairs[3].before.split(' ')[0]).toBe('4번째');
  });

  it('문장이 아주 많은 글에서 모든 문장이 조금씩 바뀌고 중간에 문장이 끼어도 비슷한 문장끼리 짝을 맞춘다', () => {
    const before = Array.from({ length: 1100 }, (_, i) => `${i + 1}번째 문장은 핵심 표현을 쓴다`);
    const after = Array.from({ length: 1100 }, (_, i) => `${i + 1}번째 문장은 새로운 표현을 쓴다`);
    after.splice(500, 0, '전혀 다른 새 문장이 여기에 들어간다');
    const started = Date.now();
    const diff = sentenceDiff(before, after);
    expect(diff.changedCount).toBe(1100);
    expect(diff.addedCount).toBe(1);
    expect(diff.removedCount).toBe(0);
    expect(diff.pairs.filter((pair) => pair.kind === '바뀜').every((pair) => pair.before.split(' ')[0] === pair.after.split(' ')[0])).toBe(true);
    expect(Date.now() - started).toBeLessThan(2000);
  });

  it('엔진이 나눈 문장 텍스트를 그대로 짝지어 넘긴다', () => {
    expect(texts('첫 문장이다. 둘째 문장이다.')).toEqual(['첫 문장이다.', '둘째 문장이다.']);
  });
});
