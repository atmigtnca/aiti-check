import { describe, expect, it } from 'vitest';
import { hasExponentialBacktrackingShape, toCustomRule } from '../src/engine/rules/customRule';
import { RuleSetValidationError, compilePattern } from '../src/rules/ruleSetModel';

describe('지수 후퇴 모양 판정', () => {
  it.each([
    '(a+)+$',
    '(a*)*b',
    '(.+)+b',
    '([가-힣]+)+$',
    '(\\w+\\s?)+$',
    '(a|aa)+$',
    '(a|a?)+',
    '.*.*b',
    'a*a*b',
    '(a+){2,}$',
    '((a+)+)+$',
  ])('위험한 모양 %s를 위험으로 본다', (pattern) => {
    expect(hasExponentialBacktrackingShape(pattern)).toBe(true);
  });

  it.each([
    '또한,',
    '[가-힣]+',
    '\\d{2,4}년',
    '(ab|cd)+',
    '(참고|출처)\\s*[:：]',
    '(ab)+c',
    '(a|b)*abb',
    '또한,\\([^)]*\\)',
    '\\b[A-Z]{2,}\\b',
    '[A-Z]+-[0-9]+',
    '(\\d+)년 (\\d+)월',
    'x(?:yz|wv)+',
    'a+b',
    '\\(a+\\)+',
    '[(a+)]+',
  ])('흔한 모양 %s를 위험으로 보지 않는다', (pattern) => {
    expect(hasExponentialBacktrackingShape(pattern)).toBe(false);
  });

  it('120자를 넘는 패턴을 위험으로 본다', () => {
    expect(hasExponentialBacktrackingShape('가'.repeat(121))).toBe(true);
    expect(hasExponentialBacktrackingShape('가'.repeat(120))).toBe(false);
  });
});

describe('위험한 사용자 규칙의 동작', () => {
  it('지수 후퇴 패턴은 어긋난 글에서 멈추지 않고 찾지 않는다', () => {
    const rule = toCustomRule({
      id: 'evil',
      name: '위험 규칙',
      pattern: '(a+)+$',
      prescription: '지운다',
      genre: '전체',
    });
    expect(rule.find(`${'a'.repeat(28)}b`)).toEqual([]);
    expect(rule.find('aaaa')).toEqual([]);
  });

  it('올바르지 않은 정규식이 저장돼 있어도 규칙 만들기가 던지지 않고 찾지 않는다', () => {
    const rule = toCustomRule({
      id: 'broken',
      name: '깨진 규칙',
      pattern: '[a-',
      prescription: '지운다',
      genre: '전체',
    });
    expect(rule.find('아무 글')).toEqual([]);
  });

  it('안전한 패턴은 종전처럼 찾는다', () => {
    const rule = toCustomRule({
      id: 'safe',
      name: '안전 규칙',
      pattern: '(참고|출처)\\s*[:：]',
      prescription: '지운다',
      genre: '전체',
    });
    expect(rule.find('참고: 자료').length).toBeGreaterThan(0);
  });

  it('만들기 단계에서 위험한 패턴을 한국어 안내로 거절한다', () => {
    expect(() => compilePattern('(a+)+$')).toThrow(RuleSetValidationError);
    expect(() => compilePattern('(a+)+$')).toThrow('멈출 수 있는 정규식');
    expect(compilePattern('(ab|cd)+').test('abcd')).toBe(true);
  });
});
