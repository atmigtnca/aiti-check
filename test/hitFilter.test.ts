import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Span } from '../src/engine/types';
import {
  collectHits,
  type HitEntry,
  hitLevel,
  isNarrowed,
  EVERY_HIT,
  levelTotals,
  normalizeFilter,
  ruleTotals,
  selectHits,
} from '../src/ui/hitFilter';

function entry(ruleId: string, level: 'priority' | 'conditional', ignored = false, sentence = 1): HitEntry {
  const span: Span = {
    ruleId,
    name: `${ruleId} 이름`,
    start: sentence * 10 + (ignored ? 1 : 0),
    end: sentence * 10 + 4,
    source: level === 'priority' ? 'pattern' : 'lexicon',
    text: '표현',
    weight: 1,
    prescription: '고친다.',
    ...(level === 'priority' ? { tier: 'change' as const } : { tier: 'conditional' as const }),
  };
  return { sentence, sentenceText: `${sentence}번째 문장이다.`, span, key: `${ruleId}:${span.start}:${span.end}`, ignored };
}

const MIXED = '이 문제에 있어 중요하다. 기업은 인력 부족이라는 도전을 해결해야 한다.';

describe('걸린 항목 거르개', () => {
  it('검사 결과의 지적을 문장 번호와 무시 여부까지 글 순서대로 모은다', () => {
    const result = analyze(MIXED, '일반');
    const ignored = new Set([`${result.spans[0].ruleId}:${result.spans[0].start}:${result.spans[0].end}`]);
    const entries = collectHits(result, ignored);
    expect(entries.map((item) => [item.sentence, item.span.ruleId])).toEqual(
      result.spans.map((span) => [entries.find((item) => item.span === span)!.sentence, span.ruleId]),
    );
    expect(entries[0].ignored).toBe(true);
    expect(entries[1].ignored).toBe(false);
    expect(entries[0].sentenceText).toBe('이 문제에 있어 중요하다.');
    expect(entries[1].sentenceText).toBe('기업은 인력 부족이라는 도전을 해결해야 한다.');
  });

  it('어휘 조건부와 가벼운 패턴은 조건부, 우선 어휘와 무거운 패턴은 우선으로 나눈다', () => {
    const [priorityPattern, conditionalLexicon] = analyze(MIXED, '일반').spans;
    const conditionalPattern: Span = { ...priorityPattern, severity: 'S3', tier: undefined };
    const priorityLexicon: Span = { ...conditionalLexicon, tier: 'change' };
    expect([conditionalLexicon.tier, hitLevel(conditionalLexicon)]).toEqual(['conditional', 'conditional']);
    expect([priorityPattern.tier, hitLevel(priorityPattern)]).toEqual(['change', 'priority']);
    expect(hitLevel(conditionalPattern)).toBe('conditional');
    expect(hitLevel(priorityLexicon)).toBe('priority');
  });

  it('규칙별 남은 수는 무시한 지적을 빼고 세며 남은 수가 큰 규칙을 앞세운다', () => {
    const totals = ruleTotals([
      entry('A-1', 'priority'),
      entry('A-1', 'priority', true, 2),
      entry('B-1', 'conditional'),
      entry('B-1', 'conditional', false, 2),
      entry('C-1', 'priority', true, 3),
    ]);
    expect(totals).toEqual([
      { ruleId: 'B-1', name: 'B-1 이름', remaining: 2, total: 2 },
      { ruleId: 'A-1', name: 'A-1 이름', remaining: 1, total: 2 },
      { ruleId: 'C-1', name: 'C-1 이름', remaining: 0, total: 1 },
    ]);
  });

  it('수준별 남은 수에서 무시한 지적을 뺀다', () => {
    const entries = [
      entry('A-1', 'priority'),
      entry('A-1', 'priority', true, 2),
      entry('B-1', 'conditional'),
      entry('B-1', 'conditional', false, 2),
    ];
    expect(levelTotals(entries)).toEqual({ priority: 1, conditional: 2 });
  });

  it('규칙·수준·무시 숨기기를 함께 적용하고 원래 순서와 원본 배열을 지킨다', () => {
    const entries = [
      entry('A-1', 'priority', false, 3),
      entry('B-1', 'conditional', true, 1),
      entry('A-1', 'priority', false, 1),
      entry('B-1', 'conditional', false, 2),
      entry('A-1', 'conditional', false, 2),
    ];
    const before = [...entries];
    expect(selectHits(entries, { ruleId: 'A-1', level: 'priority', hideIgnored: false }).map((item) => item.sentence)).toEqual([3, 1]);
    expect(selectHits(entries, { ruleId: null, level: 'conditional', hideIgnored: true }).map((item) => item.sentence)).toEqual([2, 2]);
    expect(selectHits(entries, EVERY_HIT)).toHaveLength(5);
    expect(entries).toEqual(before);
  });

  it('결과에 없는 규칙이 남은 거르개는 전체 규칙으로 되돌린다', () => {
    const entries = [entry('A-1', 'priority')];
    const stale = { ruleId: 'Z-9', level: 'priority' as const, hideIgnored: true };
    expect(normalizeFilter(stale, entries)).toEqual({ ruleId: null, level: 'priority', hideIgnored: true });
    expect(normalizeFilter({ ...stale, ruleId: 'A-1' }, entries).ruleId).toBe('A-1');
  });

  it('조건을 좁혔는지 판정한다', () => {
    expect(isNarrowed(EVERY_HIT)).toBe(false);
    expect(isNarrowed({ ...EVERY_HIT, level: 'conditional' })).toBe(true);
    expect(isNarrowed({ ...EVERY_HIT, hideIgnored: true })).toBe(true);
    expect(isNarrowed({ ...EVERY_HIT, ruleId: 'A-1' })).toBe(true);
  });

  it('우선 조건을 고르면 조건부 어휘가 빠지고 우선 지적만 남는다', () => {
    const result = analyze(MIXED, '일반');
    const entries = collectHits(result, new Set());
    const priority = selectHits(entries, { ruleId: null, level: 'priority', hideIgnored: false });
    expect(priority.length).toBeGreaterThan(0);
    expect(priority.every((item) => hitLevel(item.span) === 'priority')).toBe(true);
    expect(priority.length).toBeLessThan(entries.length);
  });
});
