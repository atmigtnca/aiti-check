import { describe, expect, it } from 'vitest';
import { lexiconEntries, loadLexiconRules } from '../src/engine/rules/lexiconAdapter';

const entry = lexiconEntries[0]!;
const emptyMatchingRule = loadLexiconRules([
  { ...entry, id: 'ZZ-01', regex: '가|말*', regex_exclude: null },
])[0]!;

describe('어휘 정규식의 빈 매치', () => {
  it('짧은 글에서는 빈 구간을 만들지 않고 실제 매치만 남긴다', () => {
    expect(emptyMatchingRule.find('가나다 보통 문장입니다.')).toEqual([{ start: 0, end: 1 }]);
  });

  it('빈 매치만 있는 정규식은 짧은 글에서 아무 구간도 내지 않는다', () => {
    const [rule] = loadLexiconRules([{ ...entry, id: 'ZZ-02', regex: '말*', regex_exclude: null }]);
    expect(rule!.find('가나다 보통 문장입니다.')).toEqual([]);
  });

  it('같은 앞부분은 짧은 글과 긴 글에서 같은 구간을 낸다', () => {
    const shortText = '가나다 보통 문장입니다.';
    const longText = `${shortText} ${'가'.repeat(2000)}`;
    const shortRanges = emptyMatchingRule.find(shortText);
    const longPrefixRanges = emptyMatchingRule.find(longText).filter((r) => r.start < shortText.length);
    expect(longPrefixRanges).toEqual(shortRanges);
    expect(emptyMatchingRule.find(longText).every((r) => r.end > r.start)).toBe(true);
  });

  it('문맥 제외는 실제 매치에 그대로 적용된다', () => {
    const [rule] = loadLexiconRules([
      { ...entry, id: 'ZZ-03', regex: '가|말*', regex_exclude: '보통' },
    ]);
    expect(rule!.find('가나다 보통 문장입니다.')).toEqual([]);
  });

  it('내장 어휘 규칙은 표본 문장에서 빈 구간을 내지 않는다', () => {
    for (const rule of loadLexiconRules()) {
      expect(rule.find('보통 문장입니다. 다른 문장도 있습니다.').every((r) => r.end > r.start)).toBe(true);
    }
  });
});
