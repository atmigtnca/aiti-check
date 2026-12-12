import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { GENRES } from '../src/engine/types';
import { literalFilter, mayMatch } from '../src/engine/rules/literalPrefilter';
import { compileRegexWithUnicodeFallback } from '../src/engine/rules/regex';
import { lexiconEntries } from '../src/engine/rules/lexiconAdapter';
import { sanitize } from '../src/engine/hygiene';

describe('어휘 규칙 회수', () => {
  it('규칙마다 제 예문을 문장 두 번으로 넣으면 그 규칙이 결과에 나온다', () => {
    const missed = lexiconEntries.filter((entry) => {
      const genre = GENRES.find((candidate) => !entry.skip_genres.includes(candidate));
      const text = `${entry.test_positive} ${entry.test_positive}`;
      const ids = analyze(text, genre).spans.map((span) => span.ruleId);
      return !ids.includes(entry.id);
    });
    expect(missed.map((entry) => entry.id)).toEqual([]);
  });

  it('예문은 규칙 자신의 빠른 거르개와 정규식을 모두 통과한다', () => {
    const broken = lexiconEntries.filter((entry) => {
      const sample = sanitize(entry.test_positive);
      const matched = compileRegexWithUnicodeFallback(entry.regex, 'g').test(sample);
      return !matched || !mayMatch(literalFilter(entry.regex), sample);
    });
    expect(broken.map((entry) => entry.id)).toEqual([]);
  });

  it('규칙마다 반대 예문은 규칙에 걸리지 않는다', () => {
    const falsePositives = lexiconEntries.filter((entry) => {
      if (!entry.test_negative) return false;
      const sample = sanitize(entry.test_negative);
      return compileRegexWithUnicodeFallback(entry.regex, 'g').test(sample);
    });
    expect(falsePositives.map((entry) => entry.id)).toEqual([]);
  });
});
