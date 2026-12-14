import { describe, expect, it } from 'vitest';
import { compileRegexWithUnicodeFallback } from '../src/engine/rules/regex';

describe('정규식 소스 안전장치', () => {
  it('문자열이 아닌 소스는 어떤 글에도 걸리지 않는다', () => {
    for (const source of [null, undefined, 123, {}]) {
      const regex = compileRegexWithUnicodeFallback(source as unknown as string);
      expect(regex.test('')).toBe(false);
      expect(regex.test('123')).toBe(false);
      expect(regex.test('글입니다')).toBe(false);
    }
  });

  it('깃발이 문자열이 아니면 없는 것으로 컴파일한다', () => {
    const regex = compileRegexWithUnicodeFallback('가.', 5 as unknown as string);
    expect(regex.test('가는')).toBe(true);
    expect(regex.flags).toContain('u');
  });

  it('정상 소스와 깃발은 종전과 같이 컴파일한다', () => {
    const regex = compileRegexWithUnicodeFallback('가.', 'g');
    expect(regex.global).toBe(true);
    expect(regex.flags).toContain('u');
    expect(compileRegexWithUnicodeFallback('글입니다').test('글입니다')).toBe(true);
  });

  it('양쪽 모두 깨진 소스는 종전과 같이 예외를 던진다', () => {
    expect(() => compileRegexWithUnicodeFallback('(')).toThrow(SyntaxError);
  });
});
