import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const countOf = (text: string, genre: Genre = '일반') =>
  analyze(text, genre).spans.filter((span) => span.ruleId === 'E-16').length;

describe('수 있게 됩니다 종결의 가능형 효능 주장', () => {
  it('비용을 줄일 수 있게 됩니다를 E-16으로 짚는다', () => {
    expect(countOf('이 제도는 지원을 통해 기업의 비용을 줄일 수 있게 됩니다.')).toBe(1);
  });

  it('매출을 늘릴 수 있게 될 것입니다와 수 있게 되었다도 E-16으로 짚는다', () => {
    expect(countOf('이 교육은 실습을 통해 신입의 역량을 늘릴 수 있게 될 것입니다.')).toBe(1);
    expect(countOf('이 자료는 조사를 통해 판단을 개선할 수 있게 되었다.')).toBe(1);
    expect(countOf('이 방식은 자료를 통해 결과를 맞출 수 있게 될 것이다.')).toBe(1);
  });

  it('수 있다와 수 있습니다는 종전대로 E-16으로 짚는다', () => {
    expect(countOf('이 제도는 지원을 통해 기업의 비용을 줄일 수 있다.')).toBe(1);
    expect(countOf('이 제도는 지원을 통해 기업의 비용을 줄일 수 있습니다.')).toBe(1);
  });

  it('통해가 없거나 효능 동사가 아닌 문장은 E-16으로 걸지 않는다', () => {
    expect(countOf('그는 서류를 읽을 수 있게 되었다.')).toBe(0);
    expect(countOf('이 자료는 조사를 통해 서류를 정리할 수 있게 되었다.')).toBe(0);
  });
});
