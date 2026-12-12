import { describe, expect, it } from 'vitest';
import { LexiconRuleAdapter, lexiconEntries } from '../src/engine/rules/lexiconAdapter';

const withNegative = lexiconEntries.filter((e) => e.test_negative);

describe(`lexicon 원본 예문: ${lexiconEntries.length}개 항목 test_positive, ${withNegative.length}개 항목 test_negative`, () => {
  it('원본 lexicon 항목은 197개다', () => {
    expect(lexiconEntries).toHaveLength(197);
  });

  it.each(lexiconEntries.map((e) => [e.id, e] as const))('lexicon %s: test_positive가 걸리고 test_negative는 안 걸린다', (_id, entry) => {
    const rule = new LexiconRuleAdapter(entry).toRule();
    expect(rule.find(entry.test_positive).length).toBeGreaterThan(0);
    if (entry.test_negative) expect(rule.find(entry.test_negative)).toHaveLength(0);
  });
});
