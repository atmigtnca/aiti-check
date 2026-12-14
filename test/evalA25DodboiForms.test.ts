import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const countOf = (text: string, genre: Genre = '일반') =>
  analyze(text, genre).spans.filter((span) => span.ruleId === 'A-25').length;

describe('돋보일 것입니다 돋보이고 있습니다 홍보 종결', () => {
  it('돋보일 것입니다를 A-25로 짚는다', () => {
    expect(countOf('그의 리더십은 이번 행사에서 돋보일 것입니다.')).toBe(1);
  });

  it('돋보이고 있습니다와 돋보이고 있다도 A-25로 짚는다', () => {
    expect(countOf('그의 실력이 현장에서 돋보이고 있습니다.')).toBe(1);
    expect(countOf('그의 실력이 현장에서 돋보이고 있다.')).toBe(1);
  });

  it('돋보입니다와 돋보인다는 종전대로 A-25로 짚는다', () => {
    expect(countOf('그의 실력이 현장에서 돋보입니다.')).toBe(1);
    expect(countOf('새 로고가 멀리서도 돋보인다.')).toBe(1);
  });

  it('돋보이고 싶어 하는 소망 문장은 A-25로 걸지 않는다', () => {
    expect(countOf('그는 팀에서 돋보이고 싶어 한다.')).toBe(0);
  });
});
