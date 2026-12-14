import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const countOf = (text: string, genre: Genre = '일반') =>
  analyze(text, genre).spans.filter((span) => span.ruleId === 'A-25').length;

describe('돋보일 거예요 주목을 받았습니다 홍보 종결', () => {
  it('돋보일 거예요와 돋보일 겁니다를 A-25로 짚는다', () => {
    expect(countOf('새 인터페이스는 돋보일 거예요.')).toBe(1);
    expect(countOf('그의 실력은 현장에서 돋보일 겁니다.')).toBe(1);
    expect(countOf('새 로고는 멀리서도 돋보일 것이에요.')).toBe(1);
  });

  it('주목을 받았습니다와 신뢰를 받았다를 A-25로 짚는다', () => {
    expect(countOf('새 제품은 출시 첫 주에 주목을 받았습니다.')).toBe(1);
    expect(countOf('신제품은 시장에서 신뢰를 받았다.')).toBe(1);
    expect(countOf('이 앱은 사용자에게 사랑을 받았습니다.')).toBe(1);
  });

  it('돋보입니다와 주목을 받고 있습니다는 종전대로 A-25로 짚는다', () => {
    expect(countOf('그의 실력이 현장에서 돋보입니다.')).toBe(1);
    expect(countOf('새 제품은 주목을 받고 있습니다.')).toBe(1);
  });

  it('소망 문장과 자료를 잘 받았습니다는 A-25로 걸지 않는다', () => {
    expect(countOf('그는 팀에서 돋보이고 싶어 한다.')).toBe(0);
    expect(countOf('보내 주신 자료를 잘 받았습니다.')).toBe(0);
    expect(countOf('새 제품은 호평을 받았습니다.')).toBe(0);
  });
});
