import { describe, expect, it } from 'vitest';
import type { RuleSetRecord } from '../src/rules/ruleSetModel';
import { filterRuleSets } from '../src/rules/ruleSetSearch';

function rule(overrides: Partial<RuleSetRecord> = {}): RuleSetRecord {
  return {
    id: 'rule-1',
    ownerId: 'me',
    name: '접속 부사 쉼표',
    pattern: '또한,',
    prescription: '접속 부사를 지우고 문장을 나눕니다.',
    genre: '전체',
    goodExample: '또한, 이 결과는 중요하다.',
    badExample: '그러나 결과는 중요하다.',
    shared: false,
    memberIds: [],
    createdAt: 1,
    updatedAt: 1,
    ...overrides,
  };
}

const RULES: RuleSetRecord[] = [
  rule({ id: 'a', name: '접속 부사 쉼표', pattern: '또한,' }),
  rule({ id: 'b', name: '영문 약어', pattern: '\\b[A-Z]{2,}\\b', prescription: '약어를 풀어 씁니다.', genre: '논문' }),
  rule({ id: 'c', name: '군더더기', pattern: '것이다', prescription: '문장을 줄입니다.', genre: '전체' }),
  rule({ id: 'd', name: '영문 코드 ABC123', pattern: '[A-Z]+-[0-9]+', prescription: '코드를 지웁니다.', genre: '일반' }),
];

describe('내 규칙 찾기', () => {
  it('찾는 말이 없으면 목록을 그대로 돌려준다', () => {
    expect(filterRuleSets(RULES, '')).toBe(RULES);
    expect(filterRuleSets(RULES, '   ')).toBe(RULES);
  });

  it('이름 일부로 찾고 대소문자를 가리지 않는다', () => {
    expect(filterRuleSets(RULES, '약어').map((item) => item.id)).toEqual(['b']);
    expect(filterRuleSets(RULES, '영문').map((item) => item.id)).toEqual(['b', 'd']);
  });

  it('정규식·처방·장르로도 찾는다', () => {
    expect(filterRuleSets(RULES, '것이다').map((item) => item.id)).toEqual(['c']);
    expect(filterRuleSets(RULES, '줄입니다').map((item) => item.id)).toEqual(['c']);
    expect(filterRuleSets(RULES, '논문').map((item) => item.id)).toEqual(['b']);
  });

  it('앞뒤 공백을 지운 말로 찾는다', () => {
    expect(filterRuleSets(RULES, '  군더더기  ').map((item) => item.id)).toEqual(['c']);
  });

  it('맞는 규칙이 없으면 빈 목록이다', () => {
    expect(filterRuleSets(RULES, '없는말')).toEqual([]);
  });

  it('분해된 한글 검색어도 이름과 매기게 찾는다', () => {
    expect(filterRuleSets(RULES, '영문'.normalize('NFD')).map((item) => item.id)).toEqual(['b', 'd']);
    expect(filterRuleSets(RULES, '영문').map((item) => item.id)).toEqual(['b', 'd']);
    expect(filterRuleSets(RULES, '군더더기'.normalize('NFD')).map((item) => item.id)).toEqual(['c']);
  });

  it('분해돼 저장된 이름도 조립된 검색어로 찾는다', () => {
    const decomposed = [rule({ id: 'e', name: '분해 이름'.normalize('NFD') })];
    expect(filterRuleSets(decomposed, '분해').map((item) => item.id)).toEqual(['e']);
    expect(filterRuleSets(decomposed, '분해'.normalize('NFD')).map((item) => item.id)).toEqual(['e']);
  });

  it('전각 영문과 숫자로 적인 검색어도 찾는다', () => {
    expect(filterRuleSets(RULES, 'ａｂｃ１２３').map((item) => item.id)).toEqual(['d']);
    expect(filterRuleSets(RULES, 'ＡＢＣ').map((item) => item.id)).toEqual(['d']);
    expect(filterRuleSets(RULES, 'ｚｚｚ').map((item) => item.id)).toEqual([]);
  });

  it('맞는 규칙이 모두면 목록을 그대로 돌려주고 걸러진 때는 순서를 지킨다', () => {
    expect(filterRuleSets(RULES, '니')).toBe(RULES);
    expect(filterRuleSets(RULES, '문장').map((item) => item.id)).toEqual(['a', 'c']);
  });
});
