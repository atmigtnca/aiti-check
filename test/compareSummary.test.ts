import { describe, expect, it } from 'vitest';
import { compare } from '../src/compare/compare';
import { comparisonSummary } from '../src/compare/compareSummary';

const BEFORE = '이 문제에 있어 중요하다. 결론적으로 설계에 있어서 핵심이다. 운영에 있어 필요하다.';
const CLEAN = '이 문제에서 중요하다. 설계에서 핵심이다. 운영에서 필요하다.';

describe('전후 비교 요약 표', () => {
  it('점수·등급·걸린 곳·문서 경고를 원문·고친 글·변화로 적는다', () => {
    const comparison = compare(BEFORE, CLEAN, '일반');
    const rows = comparisonSummary(comparison);
    expect(rows.map((row) => row.label)).toEqual(['점수(100자당)', '등급', '걸린 곳', '문서 경고']);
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

  it('문서 경고가 늘면 나빠진 쪽으로 적는다', () => {
    const rows = comparisonSummary(compare('그는 갔다. 그녀는 보았다. 아이는 잤다. 우리는 먹었다.', '그는 갑니다. 그는 봅니다. 그는 잡니다. 그는 먹습니다.'));
    expect(rows[3].change.startsWith('+')).toBe(true);
    expect(rows[3].tone).toBe('worse');
  });
});
