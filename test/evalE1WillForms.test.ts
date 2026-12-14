import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const countOf = (text: string, genre: Genre = '일반') =>
  analyze(text, genre).spans.filter((span) => span.ruleId === 'E-1').length;

describe('있을 겁니다와 줄 겁니다 종결의 막연한 효과 주장', () => {
  it('효과가 있을 겁니다를 E-1로 짚는다', () => {
    expect(countOf('이 방법은 효과가 있을 겁니다.')).toBe(1);
  });

  it('효과를 줄 겁니다와 효과가 있을 거예요도 E-1으로 짚는다', () => {
    expect(countOf('이 방법은 효과를 줄 겁니다.')).toBe(1);
    expect(countOf('이 방법은 효과가 있을 거예요.')).toBe(1);
    expect(countOf('이 방법은 효과를 줄 거예요.')).toBe(1);
  });

  it('효과가 있을 것이다와 효과를 줄 것이다는 종전대로 E-1으로 짚는다', () => {
    expect(countOf('이 방법은 효과가 있을 것이다.')).toBe(1);
    expect(countOf('이 방법은 효과를 줄 것이다.')).toBe(1);
  });

  it('있을 수 있다와 줄 수 있다라는 완곡한 가능형은 종전대로 짚지 않는다', () => {
    expect(countOf('이 방법은 효과가 있을 수 있다.')).toBe(0);
    expect(countOf('이 방법은 효과를 줄 수 있다.')).toBe(0);
  });
});
