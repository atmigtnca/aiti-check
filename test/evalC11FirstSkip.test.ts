import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { genreKit } from '../src/engine/genre';
import type { Genre } from '../src/engine/types';

const ONE = '하고, 끝.';
const THREE = '하고, 먹으며, 자지만, 끝.';
const SIX = '하고, 먹으며, 자지만, 놀고, 쉬며, 일하지만, 끝.';

function c11(genre: Genre, text: string) {
  return analyze(text, genre).spans.filter((s) => s.ruleId === 'C-11');
}

describe('논문과 일반 연결어미 쉼표 첫 적중 제외', () => {
  it('논문에서는 첫 적중 하나만 빼고 나머지는 S3로 센다', () => {
    expect(c11('논문', ONE)).toHaveLength(0);
    const hits = c11('논문', THREE);
    expect(hits.map((s) => s.text)).toEqual(['으며,', '자지만,']);
    expect(hits.every((s) => s.severity === 'S3' && s.weight === 1)).toBe(true);
    expect(c11('논문', SIX)).toHaveLength(5);
  });

  it('일반에서는 첫 적중 하나만 빼고 나머지는 S2로 센다', () => {
    expect(c11('일반', ONE)).toHaveLength(0);
    const hits = c11('일반', THREE);
    expect(hits.map((s) => s.text)).toEqual(['으며,', '자지만,']);
    expect(hits.every((s) => s.severity === 'S2' && s.weight === 2)).toBe(true);
    expect(c11('일반', SIX)).toHaveLength(5);
  });

  it('보고서에서는 첫 적중 제외를 적용하지 않고 메일에서는 첫 세 적중 제외를 그대로 둔다', () => {
    expect(c11('보고서', THREE)).toHaveLength(0);
    expect(c11('보고서', SIX)).toHaveLength(6);
    expect(c11('메일', THREE)).toHaveLength(0);
    expect(c11('메일', SIX)).toHaveLength(3);
  });

  it('논문과 일반 키트만 C-11 첫 적중 제외 1회를 적는다', () => {
    expect(genreKit('논문').createThresholds().patternFirstHitSkip['C-11']).toBe(1);
    expect(genreKit('일반').createThresholds().patternFirstHitSkip['C-11']).toBe(1);
    expect(genreKit('메일').createThresholds().patternFirstHitSkip['C-11']).toBe(3);
    expect(genreKit('보고서').createThresholds().patternFirstHitSkip['C-11']).toBeUndefined();
    expect(genreKit('논문').createThresholds().patternFirstHitSkip['A-26']).toBeUndefined();
    expect(genreKit('일반').createThresholds().patternFirstHitSkip['A-26']).toBeUndefined();
  });
});
