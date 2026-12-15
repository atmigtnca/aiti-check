import { describe, expect, it } from 'vitest';
import { lexiconEntries, LexiconRuleAdapter } from '../../src/engine/rules/lexiconAdapter';
import { toCustomRule } from '../../src/engine/rules/customRule';
import type { Rule } from '../../src/engine/types';

const REQUIRED_KEYS: readonly (keyof Rule)[] = ['id', 'source', 'name', 'prescription', 'skipGenres', 'restore', 'find'];

describe('Adapter Rule 변환', () => {
  it('원본 lexicon 항목과 toCustomRule이 같은 Rule 모양을 돌려준다', () => {
    const entry = lexiconEntries.find((candidate) => candidate.test_positive !== '') ?? lexiconEntries[0];
    const lexiconRule = new LexiconRuleAdapter(entry).toRule();
    const customRule = toCustomRule({
      id: '1',
      name: '내 규칙',
      pattern: '테스트',
      prescription: '다르게 쓴다.',
      genre: '전체',
    });
    for (const rule of [lexiconRule, customRule]) {
      for (const key of REQUIRED_KEYS) {
        expect(rule[key]).toBeDefined();
      }
    }
    expect(lexiconRule.source).toBe('lexicon');
    expect(customRule.source).toBe('custom');
    expect(lexiconRule.find(entry.test_positive).length).toBeGreaterThan(0);
    expect(customRule.find('테스트 문장이다.').length).toBeGreaterThan(0);
  });

  it('패턴 어댑터도 같은 Rule 계약을 만들고 정규식 일치를 돌려준다', () => {
    const rule = toCustomRule({
      id: '2',
      name: '표본',
      pattern: '가[A-Z]다',
      prescription: '고친다.',
      genre: '일반',
    });
    expect(rule.find('가B다')).toEqual([{ start: 0, end: 3 }]);
    expect(rule.skipGenres).not.toContain('일반');
  });
});
