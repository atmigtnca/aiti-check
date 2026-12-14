import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const countOf = (text: string, genre: Genre = '일반') =>
  analyze(text, genre).spans.filter((span) => span.ruleId === 'A-37').length;

describe('한 단계 더 나아가야 걸어가겠습니다 구호', () => {
  it('한 단계 더 나아가야 할 때입니다를 A-37로 짚는다', () => {
    expect(countOf('이제 한 단계 더 나아가야 할 때입니다.')).toBe(1);
    expect(countOf('우리는 한 단계 더 나아가야 합니다.')).toBe(1);
  });

  it('변함없이 걸어가겠습니다와 묵묵히 걸어가고 있습니다를 A-37로 짚는다', () => {
    expect(countOf('변함없이 걸어가겠습니다.')).toBe(1);
    expect(countOf('묵묵히 걸어가고 있습니다.')).toBe(1);
    expect(countOf('흔들림 없이 걸어가겠습니다.')).toBe(1);
  });

  it('한 걸음 더 나아가야 할 때와 흔들림 없이 나아가겠습니다는 종전대로 A-37로 짚는다', () => {
    expect(countOf('한 걸음 더 나아가야 할 때입니다.')).toBe(1);
    expect(countOf('흔들림 없이 나아가겠습니다.')).toBe(1);
  });

  it('부사 없는 걸어가와 지난 일을 말한 문장은 A-37로 걸지 않는다', () => {
    expect(countOf('그는 앞으로 걸어갑니다.')).toBe(0);
    expect(countOf('우리는 한 단계 더 나아갔습니다.')).toBe(0);
  });
});
