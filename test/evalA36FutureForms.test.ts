import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const countOf = (text: string, genre: Genre = '일반') =>
  analyze(text, genre).spans.filter((span) => span.ruleId === 'A-36').length;

describe('나갈 겁니다와 나갈 것입니다 종결의 마련·계획 예고 구호', () => {
  it('토대를 마련해 나갈 겁니다를 A-36으로 짚는다', () => {
    expect(countOf('토대를 마련해 나갈 겁니다.')).toBe(1);
  });

  it('제도를 정비해 나갈 것입니다와 절차를 점검할 겁니다도 A-36으로 짚는다', () => {
    expect(countOf('제도를 정비해 나갈 것입니다.')).toBe(1);
    expect(countOf('절차를 점검할 겁니다.')).toBe(1);
  });

  it('역량을 강화해 나갈 거예요와 방안을 마련해 나갈 거예요도 A-36으로 짚는다', () => {
    expect(countOf('역량을 강화해 나갈 거예요.')).toBe(1);
    expect(countOf('방안을 마련해 나갈 거예요.')).toBe(1);
  });

  it('마련해 나갈 계획입니다와 점검할 예정입니다는 종전대로 A-36으로 짚는다', () => {
    expect(countOf('토대를 마련해 나갈 계획입니다.')).toBe(1);
    expect(countOf('절차를 점검할 예정입니다.')).toBe(1);
  });

  it('이미 한 일이나 점검 대상이 아닌 문장은 A-36으로 걸지 않는다', () => {
    expect(countOf('제도를 정비했습니다.')).toBe(0);
    expect(countOf('회의를 시작할 겁니다.')).toBe(0);
  });
});
