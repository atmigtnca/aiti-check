import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const countOf = (text: string, genre: Genre = '일반') =>
  analyze(text, genre).spans.filter((span) => span.ruleId === 'A-25').length;

describe('돋보여 줄 것입니다 같은 융합형도 A-25로 짚음', () => {
  it('제품을 돋보여 줄 것입니다를 A-25로 짚는다', () => {
    expect(countOf('이 디자인은 제품을 돋보여 줄 것입니다.')).toBe(1);
  });

  it('상품을 돋보여 줄 겁니다와 돋보여 주고 있습니다도 A-25로 짚는다', () => {
    expect(countOf('새 포장이 상품을 돋보여 줄 겁니다.')).toBe(1);
    expect(countOf('로고가 건물을 돋보여 주고 있습니다.')).toBe(1);
    expect(countOf('로고가 건물을 돋보여 주고 있다.')).toBe(1);
  });

  it('돋보일 것입니다와 돋보입니다는 종전대로 A-25로 짚는다', () => {
    expect(countOf('그의 리더십은 이번 행사에서 돋보일 것입니다.')).toBe(1);
    expect(countOf('그의 실력이 현장에서 돋보입니다.')).toBe(1);
  });

  it('돋보이고 싶어 하는 소망 문장은 A-25로 걸지 않는다', () => {
    expect(countOf('그는 팀에서 돋보이고 싶어 한다.')).toBe(0);
  });
});
