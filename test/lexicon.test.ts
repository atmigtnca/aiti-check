import { describe, expect, it } from 'vitest';
import { LexiconRuleAdapter, lexiconEntries } from '../src/engine/rules/lexiconAdapter';

const withNegative = lexiconEntries.filter((e) => e.test_negative);
const REPEATED_POSITIVE_IDS: Readonly<Record<string, true>> = { 'WEB-066': true, 'WEB-078': true, 'INJ-14': true };

describe(`lexicon 원본 예문: ${lexiconEntries.length}개 항목 test_positive, ${withNegative.length}개 항목 test_negative`, () => {
  it('원본 lexicon 항목은 197개다', () => {
    expect(lexiconEntries).toHaveLength(197);
  });

  it.each(lexiconEntries.map((e) => [e.id, e] as const))('lexicon %s: test_positive가 걸리고 test_negative는 안 걸린다', (_id, entry) => {
    const rule = new LexiconRuleAdapter(entry).toRule();
    const positive = REPEATED_POSITIVE_IDS[_id] ? `${entry.test_positive} ${entry.test_positive}` : entry.test_positive;
    expect(rule.find(positive).length).toBeGreaterThan(0);
    if (entry.test_negative) expect(rule.find(entry.test_negative)).toHaveLength(0);
  });
});

describe('긴 글 창 나누기', () => {
  const cases: [string, string][] = [
    ['L-17', '불평등이라는 렌즈로 보면 이 정책은 다르게 읽힌다.'],
    ['L-51', '이 사례는 사전 검증의 중요성을 강조한다.'],
    ['L-24', '이 연구는 기술과 인문학의 교차점에 서 있다.'],
    ['L-04', '바로 이곳이 사람의 판단이 필요한 자리다.'],
    ['L-87', '. 동시에, 다음 문제를 본다.'],
    ['WEB-015', '도해를'],
  ];

  it.each(cases)('%s 매치가 창 경계를 넘어도 한 번 찾는다', (id, positive) => {
    const entry = lexiconEntries.find((e) => e.id === id)!;
    const rule = new LexiconRuleAdapter(entry).toRule();
    for (const padding of [1_400, 1_500, 2_600, 5_000]) {
      const text = `${'가'.repeat(padding)} ${positive}${'나'.repeat(2_000)}`;
      const hits = rule.find(text).filter((range) => range.start >= padding && range.start < padding + positive.length + 1);
      expect(hits).toHaveLength(1);
    }
  });

  it('겹침 안의 매치는 창마다 중복되지 않는다', () => {
    const entry = lexiconEntries.find((e) => e.id === 'L-24')!;
    const rule = new LexiconRuleAdapter(entry).toRule();
    const text = '가'.repeat(2_000) + '이 연구는 기술과 인문학의 교차점에 서 있다.' + '나'.repeat(2_000);
    const keys = rule.find(text).map((range) => `${range.start}:${range.end}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
