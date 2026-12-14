import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const countOf = (text: string, genre: Genre = '일반') =>
  analyze(text, genre).spans.filter((span) => span.ruleId === 'A-36').length;

describe('마련해 나갈 계획입니다 점검할 예정입니다 예고 종결', () => {
  it('마련해 나갈 계획입니다·예정입니다를 A-36으로 짚는다', () => {
    expect(countOf('시는 기반을 마련해 나갈 계획입니다.')).toBe(1);
    expect(countOf('시는 기반을 마련해 나갈 예정입니다.')).toBe(1);
    expect(countOf('시는 토대를 마련해 나갈 계획이다.')).toBe(1);
  });

  it('점검할 예정입니다와 정비해 나갈 계획입니다를 A-36으로 짚는다', () => {
    expect(countOf('시는 절차를 점검할 예정입니다.')).toBe(1);
    expect(countOf('시는 제도를 정비해 나갈 계획입니다.')).toBe(1);
    expect(countOf('시는 시설을 보완해 나갈 예정이다.')).toBe(1);
  });

  it('마련해 나갈 것입니다와 점검할 계획입니다는 종전대로 A-36으로 짚는다', () => {
    expect(countOf('시는 기반을 마련해 나갈 것입니다.')).toBe(1);
    expect(countOf('시는 절차를 점검할 계획입니다.')).toBe(1);
    expect(countOf('시는 기반을 마련해 갈 계획이다.')).toBe(1);
  });

  it('이미 점검한 사실 문장은 A-36으로 걸지 않는다', () => {
    expect(countOf('시는 절차를 점검했습니다.')).toBe(0);
    expect(countOf('시는 제도를 정비했습니다.')).toBe(0);
  });
});
