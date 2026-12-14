import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { NO_RULE_HITS, ruleHitCounts, rulesWithHits, totalHits } from '../src/rules/ruleHits';

describe('지금 검사한 글에서 걸린 규칙 세기', () => {
  it('규칙마다 걸린 횟수를 세고 같은 규칙은 더한다', () => {
    const result = analyze('결론적으로 이 정책은 효과적이다. 결론적으로 더 많은 검토가 필요하다. 결론적으로 성과를 얻었다.', '일반');
    const counts = ruleHitCounts(result.spans);
    expect(counts.get('D-1')).toBe(3);
    expect(counts.get('E-1')).toBe(1);
    expect([...counts.keys()]).toEqual(['D-1', 'E-1']);
  });

  it('걸린 곳이 없으면 횟수도 합계도 0이다', () => {
    const result = analyze('오늘은 비가 온다.', '일반');
    expect(result.spans).toEqual([]);
    expect(ruleHitCounts(result.spans).size).toBe(0);
    expect(totalHits(NO_RULE_HITS)).toBe(0);
  });

  it('합계는 모든 규칙의 횟수를 더한 값이다', () => {
    const result = analyze('이 문제에 있어 가장 중요한 것은 효율성이다. 결론적으로 더 나은 결과를 얻을 수 있다.', '일반');
    const counts = ruleHitCounts(result.spans);
    expect(counts.size).toBeGreaterThan(1);
    expect(totalHits(counts)).toBe(result.spans.length);
  });

  it('걸린 규칙만 원래 순서대로 남기고 걸리지 않은 규칙은 뺀다', () => {
    const rules = [
      { id: 'A-3' },
      { id: 'B-1' },
      { id: 'D-1' },
    ];
    const counts = ruleHitCounts(analyze('이 문제에 있어 결론적으로 핵심이다.', '일반').spans);
    expect(rulesWithHits(rules, counts).map((rule) => rule.id)).toEqual(rules.filter((rule) => counts.has(rule.id)).map((rule) => rule.id));
    expect(rulesWithHits(rules, new Map([['B-1', 0]])).map((rule) => rule.id)).toEqual([]);
  });

  it('깨진 걸린 곳은 건너뛰고 규칙 번호가 문자열이 아닌 횟수는 세지 않는다', () => {
    const spans = [null, { ruleId: 42 }, { ruleId: '' }, { ruleId: 'A-1' }, { ruleId: 'A-1' }] as unknown as Parameters<
      typeof ruleHitCounts
    >[0];
    const counts = ruleHitCounts(spans);
    expect([...counts]).toEqual([['A-1', 2]]);
  });

  it('숫자가 아닌 횟수와 음수는 0으로 다듬어 합계와 걸린 규칙을 맞춘다', () => {
    const counts = new Map<string, number>([
      ['A-1', Number.NaN],
      ['B-2', Infinity],
      ['C-3', -2],
      ['D-4', 2.7],
      ['E-5', 0.5],
    ]);
    expect(totalHits(counts)).toBe(2);
    expect(rulesWithHits([{ id: 'A-1' }, { id: 'D-4' }, { id: 'E-5' }], counts).map((rule) => rule.id)).toEqual(['D-4']);
  });
});
