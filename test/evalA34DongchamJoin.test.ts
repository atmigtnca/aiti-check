import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const countOf = (text: string, genre: Genre = '일반') =>
  analyze(text, genre).spans.filter((span) => span.ruleId === 'A-34').length;

describe('우리 모두 함께 동참합시다 같은 동참 호소도 A-34로 짚음', () => {
  it('우리 모두 함께 동참합시다를 A-34로 짚는다', () => {
    expect(countOf('우리 모두 함께 동참합시다.')).toBe(1);
  });

  it('모두 함께 참여해 갑시다를 A-34로 짚는다', () => {
    expect(countOf('모두 함께 참여해 갑시다.')).toBe(1);
  });

  it('우리 모두 함께 노력해야 합니다는 종전대로 A-34로 짚는다', () => {
    expect(countOf('우리 모두 함께 노력해야 합니다.')).toBe(1);
  });

  it('공동체 말머리 없는 동참합시다와 모두 함께 웃었다는 A-34로 걸지 않는다', () => {
    expect(countOf('행사에 동참합시다.')).toBe(0);
    expect(countOf('모두 함께 웃었다.')).toBe(0);
  });
});
