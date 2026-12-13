import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { ALL_PATTERNS } from '../src/engine/rules/allPatterns';
import { literalFilter, mayMatch } from '../src/engine/rules/literalPrefilter';
import { LexiconRuleAdapter, lexiconEntries } from '../src/engine/rules/lexiconAdapter';
import { compileRegexWithUnicodeFallback } from '../src/engine/rules/regex';

function fastestRun(run: () => void): number {
  run();
  const times = [0, 1, 2].map(() => {
    const started = performance.now();
    run();
    return performance.now() - started;
  });
  return Math.min(...times);
}

const TEXTS = [
  ...lexiconEntries.map((entry) => entry.test_positive),
  ...lexiconEntries.filter((entry) => entry.test_negative).map((entry) => entry.test_negative as string),
  '불평등이라는 렌즈로 보면 이 정책은 다르게 읽힌다.',
  '이 사례는 사전 검증의 중요성을 강조한다.',
  '바로 이곳이 사람의 판단이 필요한 자리다.',
  '이 연구는 기술과 인문학의 교차점에 서 있다.',
  '가나다라 마바사 아자차카 타파하.',
  '자리 렌즈 중요성 교차점',
];

describe('어휘 정규식 거르개', () => {
  it('원본 정규식이 걸리는 글은 거르개도 통과시킨다', () => {
    const blocked = lexiconEntries.flatMap((entry) => {
      const filter = literalFilter(entry.regex);
      return TEXTS.filter((text) => compileRegexWithUnicodeFallback(entry.regex).test(text) && !mayMatch(filter, text)).map(
        (text) => `${entry.id}: ${text.slice(0, 20)}`,
      );
    });
    expect(blocked).toEqual([]);
  });

  it('걸리는 자리가 없는 글은 정규식을 돌리기 전에 막는다', () => {
    const filter = literalFilter(lexiconEntries.find((entry) => entry.id === 'L-17')!.regex);
    expect(mayMatch(filter, '가'.repeat(20_000))).toBe(false);
    expect(mayMatch(filter, '불평등이라는 렌즈로 보면 이 정책은 다르게 읽힌다.')).toBe(true);
  });

  it('선택지를 가진 묶음은 그중 하나가 있어야 통과한다', () => {
    const filter = literalFilter('(?:중요성|필요성)을 강조한다');
    expect(mayMatch(filter, '이 사례는 중요성을 강조한다.')).toBe(true);
    expect(mayMatch(filter, '이 사례는 필요성을 강조한다.')).toBe(true);
    expect(mayMatch(filter, '이 사례는 배경을 설명한다.')).toBe(false);
  });

  it('갈래가 나뉘는 정규식은 모든 갈래에 있는 글자만 거르개로 쓴다', () => {
    const filter = literalFilter('(?:하는 )?자리(?:다|이다)|(?:바로 )?자리에서 갈린다');
    expect(filter?.literal).toBe('자리');
    expect(mayMatch(filter, '그 자리다.')).toBe(true);
    expect(mayMatch(filter, '다른 곳이다.')).toBe(false);
  });

  it('2만 자가 같은 글자로만 이뤄져도 100ms 안에 검사한다', () => {
    const text = '가'.repeat(20_000);
    expect(fastestRun(() => analyze(text))).toBeLessThan(100);
  });

  it('2만 자 사람 글 검사가 100ms 안에 끝난다', () => {
    const paragraph = lexiconEntries
      .slice(0, 12)
      .map((entry) => entry.test_positive)
      .join(' ');
    const text = paragraph.repeat(Math.ceil(20_000 / paragraph.length)).slice(0, 20_000);
    expect(fastestRun(() => analyze(text))).toBeLessThan(100);
  });

  it('갈래마다 다른 필수 글자가 있어도 한 갈래라도 글에 있으면 통과시킨다', () => {
    const filter = literalFilter('들여다보|들여다봐|버팀목|디딤돌');
    expect(filter?.branches).toHaveLength(4);
    expect(mayMatch(filter, '우리를 들여다봐라.')).toBe(true);
    expect(mayMatch(filter, '든든한 버팀목이다.')).toBe(true);
    expect(mayMatch(filter, '그냥 지나간다.')).toBe(false);
  });

  it('공통 글자만 있는 글은 갈래 어느 것도 성립하지 않으며 거른다', () => {
    const filter = literalFilter('혁신적인 성과|전략적인 성과');
    expect(mayMatch(filter, '평범한 성과였다.')).toBe(false);
    expect(mayMatch(filter, '혁신적인 성과였다.')).toBe(true);
  });

  it('묶음 안의 갈래도 재귀로 거르개를 만든다', () => {
    const filter = literalFilter('(?:혁신적인?|전략적인?) 성과');
    expect(mayMatch(filter, '혁신적 성과다.')).toBe(true);
    expect(mayMatch(filter, '전략적인 성과다.')).toBe(true);
    expect(mayMatch(filter, '평범한 성과다.')).toBe(false);
  });

  it('묶음의 양이 0부터 시작하면 묶음 안 글자는 강요하지 않는다', () => {
    const optional = literalFilter('(?:가|나)?다');
    expect(mayMatch(optional, '다.')).toBe(true);
    const required = literalFilter('(?:가|나)+다');
    expect(mayMatch(required, '가다.')).toBe(true);
    expect(mayMatch(required, '바.')).toBe(false);
  });

  it('모든 어휘와 패턴 규칙이 거르개를 가진다', () => {
    const unfiltered = [
      ...lexiconEntries.filter((entry) => literalFilter(entry.regex) === null).map((entry) => entry.id),
      ...ALL_PATTERNS.filter((pattern) => literalFilter(pattern.regex) === null).map((pattern) => pattern.id),
    ];
    expect(unfiltered).toEqual([]);
  });

  it('패턴 정규식이 걸리는 글은 패턴 거르개도 통과시킨다', () => {
    const blocked = ALL_PATTERNS.flatMap((pattern) => {
      const filter = literalFilter(pattern.regex);
      const regex = compileRegexWithUnicodeFallback(pattern.regex);
      return TEXTS.filter((text) => regex.test(text) && !mayMatch(filter, text)).map(
        (text) => `${pattern.id}: ${text.slice(0, 20)}`,
      );
    });
    expect(blocked).toEqual([]);
  });

  it('되풀이가 많은 정규식도 없는 글자 하나로 먼저 거른다', () => {
    const entry = {
      ...lexiconEntries[0],
      id: 'T-1',
      regex: '(?:가+)+나',
      regex_exclude: null,
    };
    const rule = new LexiconRuleAdapter(entry).toRule();
    const started = performance.now();
    expect(rule.find('가'.repeat(20_000))).toEqual([]);
    expect(performance.now() - started).toBeLessThan(1_000);
  });
});
