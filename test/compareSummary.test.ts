import { describe, expect, it } from 'vitest';
import { compare } from '../src/compare/engineCompare';
import { comparisonSummary } from '../src/compare/compareSummary';
import { visibleResult } from '../src/engine/ignored';
import { spanKey } from '../src/prompt/promptBuilder';

const BEFORE = '이 문제에 있어 중요하다. 결론적으로 설계에 있어서 핵심이다. 운영에 있어 필요하다.';
const CLEAN = '이 문제에서 중요하다. 설계에서 핵심이다. 운영에서 필요하다.';

describe('전후 비교 요약 표', () => {
  it('점수·등급·걸린 곳·문서 경고를 원문·고친 글·변화로 적는다', () => {
    const comparison = compare(BEFORE, CLEAN, '일반');
    const rows = comparisonSummary(comparison);
    expect(rows.map((row) => row.label)).toEqual(['점수(100자당)', '등급', '걸린 곳', '문서 경고', '본문 글자 수', '문장 수', '바뀐 문장']);
    expect(rows[0]).toMatchObject({
      before: `${comparison.before.score.per100}`,
      after: `${comparison.after.score.per100}`,
      change: `${comparison.scoreDelta > 0 ? '+' : ''}${comparison.scoreDelta}`,
    });
    expect(rows[2]).toMatchObject({
      before: `${comparison.before.spans.length}개`,
      after: `${comparison.after.spans.length}개`,
      change: `${comparison.after.spans.length - comparison.before.spans.length}개`,
    });
  });

  it('본문 글자 수와 문장 수를 원문·고친 글 값과 변화로 함께 적는다', () => {
    const comparison = compare(BEFORE, CLEAN, '일반');
    const rows = comparisonSummary(comparison);
    expect(rows[4]).toMatchObject({
      label: '본문 글자 수',
      before: `${comparison.before.doc.bodyChars()}자`,
      after: `${comparison.after.doc.bodyChars()}자`,
      change: `${comparison.after.doc.bodyChars() - comparison.before.doc.bodyChars()}자`,
      tone: 'same',
    });
    expect(rows[5]).toMatchObject({
      label: '문장 수',
      before: '3개',
      after: '3개',
      change: '0개',
      tone: 'same',
    });
  });

  it('바뀐 문장 행에 그대로·바뀜·빠진 문장 수를 문장 짝짓기로 적는다', () => {
    const rows = comparisonSummary(
      compare('그는 아침에 신문을 읽었다. 그리고 커피를 마셨다. 밖으로 나갔다.', '그는 아침에 잡지를 읽었다. 그리고 커피를 마셨다.'),
    );
    expect(rows[6]).toMatchObject({
      label: '바뀐 문장',
      before: '3문장 중 그대로 1개',
      after: '2문장 중 그대로 1개',
      change: '바뀐 문장 1개 · 빠진 문장 1개 · 그대로 1개',
      tone: 'same',
    });
  });

  it('같은 글을 비교하면 바뀐 문장 행도 그대로라고 적고 무시해도 수가 같다', () => {
    const comparison = compare(BEFORE, BEFORE);
    expect(comparisonSummary(comparison)[6]).toMatchObject({
      before: '3문장 중 그대로 3개',
      after: '3문장 중 그대로 3개',
      change: '바뀐 문장 0개 · 그대로 3개',
    });
    const ignored = new Set(comparison.after.spans.map(spanKey));
    expect(comparisonSummary(comparison, ignored)[6].change).toBe('바뀐 문장 0개 · 그대로 3개');
  });

  it('AI가 글을 크게 줄이면 줄어든 글자 수를 음수로 적는다', () => {
    const rows = comparisonSummary(compare('첫 문장입니다. 둘째 문장입니다. 셋째 문장입니다.', '첫 문장입니다.', '일반'));
    expect(rows[4].change.startsWith('-')).toBe(true);
    expect(rows[5]).toMatchObject({ before: '3개', after: '1개', change: '-2개' });
  });

  it('등급이 바뀌면 바뀜, 점수가 줄면 좋아진 쪽으로 적는다', () => {
    const rows = comparisonSummary(compare(BEFORE, CLEAN, '일반'));
    expect(rows[0].tone).toBe('better');
    expect(rows[1]).toMatchObject({ before: '높음', after: '낮음', change: '바뀜', tone: 'better' });
  });

  it('같은 글을 비교하면 변화는 0이고 등급은 그대로다', () => {
    const rows = comparisonSummary(compare(CLEAN, CLEAN, '일반'));
    expect(rows[0].change).toBe('0');
    expect(rows[1].change).toBe('그대로');
    expect(rows[1].tone).toBe('same');
    expect(rows[2]).toMatchObject({ change: '0개', tone: 'same' });
    expect(rows[3]).toMatchObject({ change: '0개', tone: 'same' });
  });

  it('무시한 지적을 빼면 점수 변화가 보이는 점수 차이와 맞는다', () => {
    const comparison = compare(
      '이 문제에 있어 중요하다. 결론적으로 설계에서 핵심이다.',
      '이 문제에 있어 중요하다. 결론적으로 설계에서 핵심이다. 운영에 있어 필요하다. 게다가 운영에 있어 필요하다.',
      '일반',
    );
    const ignored = new Set(comparison.after.spans.map(spanKey));
    const rows = comparisonSummary(comparison, ignored);
    expect(rows[0]).toMatchObject({
      before: `${comparison.before.score.per100}`,
      after: '0',
      change: `${-comparison.before.score.per100}`,
      tone: 'better',
    });
    expect(rows[2]).toMatchObject({ after: '0개', tone: 'better' });
  });

  it('고친 글이 보이는 결과로 이미 바뀐 비교도 점수 변화를 다시 계산한다', () => {
    const comparison = compare(
      '이 문제에 있어 중요하다. 결론적으로 설계에서 핵심이다.',
      '이 문제에 있어 중요하다. 결론적으로 설계에서 핵심이다. 운영에 있어 필요하다. 게다가 운영에 있어 필요하다.',
      '일반',
    );
    const shown = { ...comparison, after: visibleResult(comparison.after, new Set(comparison.after.spans.map(spanKey))) };
    const rows = comparisonSummary(shown);
    expect(rows[0]).toMatchObject({ after: '0', change: `${-comparison.before.score.per100}`, tone: 'better' });
    expect(rows[1]).toMatchObject({ after: '낮음', tone: 'better' });
  });

  it('문서 경고가 늘면 나빠진 쪽으로 적는다', () => {
    const rows = comparisonSummary(compare('그는 갔다. 그녀는 보았다. 아이는 잤다. 우리는 먹었다.', '그는 갑니다. 그는 봅니다. 그는 잡니다. 그는 먹습니다.'));
    expect(rows[3].change.startsWith('+')).toBe(true);
    expect(rows[3].tone).toBe('worse');
  });
});
