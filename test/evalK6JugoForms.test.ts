import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const countOf = (text: string, genre: Genre = '일반') =>
  analyze(text, genre).spans.filter((span) => span.ruleId === 'K-6').length;

describe('깊은 울림을 주고 있습니다 진행 종결의 감상 종결', () => {
  it('깊은 울림을 주고 있습니다를 K-6으로 짚는다', () => {
    expect(countOf('그의 마지막 말은 관객에게 깊은 울림을 주고 있습니다.')).toBe(1);
  });

  it('깊은 울림을 주고 있다와 주고 있었다도 K-6으로 짚는다', () => {
    expect(countOf('그 발언은 청중에게 깊은 울림을 주고 있다.')).toBe(1);
    expect(countOf('이 곡은 오래도록 깊은 울림을 주고 있었다.')).toBe(1);
  });

  it('깊은 울림을 주었습니다와 준다도 종전대로 K-6으로 짚는다', () => {
    expect(countOf('그의 마지막 말은 깊은 울림을 주었습니다.')).toBe(1);
    expect(countOf('그의 마지막 말은 깊은 울림을 준다.')).toBe(1);
  });

  it('울림을 주고 싶다는 소망 문장은 K-6으로 걸지 않는다', () => {
    expect(countOf('그는 깊은 울림을 주고 싶다고 말했다.')).toBe(0);
  });
});
