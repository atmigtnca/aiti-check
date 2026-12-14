import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const countOf = (text: string, genre: Genre = '일반') =>
  analyze(text, genre).spans.filter((span) => span.ruleId === 'E-16').length;

describe('수 있게 될 겁니다 종결의 가능형 효능 주장', () => {
  it('업무를 줄일 수 있게 될 겁니다를 E-16으로 짚는다', () => {
    expect(countOf('이 도구를 통해 업무를 줄일 수 있게 될 겁니다.')).toBe(1);
  });

  it('비용을 낮출 수 있게 될 거예요와 경험을 높일 수 있게 될 거예요도 E-16으로 짚는다', () => {
    expect(countOf('이 도구를 통해 비용을 낮출 수 있게 될 거예요.')).toBe(1);
    expect(countOf('기술을 통해 생활을 바꿀 수 있게 될 겁니다.')).toBe(0);
    expect(countOf('서비스를 통해 경험을 높일 수 있게 될 거예요.')).toBe(1);
  });

  it('수 있게 될 것입니다와 수 있게 됩니다는 종전대로 E-16으로 짚는다', () => {
    expect(countOf('이 기능을 통해 비용을 낮출 수 있게 될 것입니다.')).toBe(1);
    expect(countOf('이 기능을 통해 비용을 낮출 수 있게 됩니다.')).toBe(1);
  });

  it('통해가 없거나 효능 동사가 아닌 문장은 E-16으로 걸지 않는다', () => {
    expect(countOf('그는 서류를 읽을 수 있게 될 겁니다.')).toBe(0);
    expect(countOf('이 자료는 조사를 통해 서류를 정리할 수 있게 될 거예요.')).toBe(0);
  });
});
