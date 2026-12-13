import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { genreKit } from '../src/engine/genre';
import type { Genre } from '../src/engine/types';

const THREE = '하고, 먹으며, 자지만, 끝.';
const SIX = '하고, 먹으며, 자지만, 놀고, 쉬며, 일하지만, 끝.';
const EIGHT = '하고, 먹으며, 자지만, 놀고, 쉬며, 일하지만, 걷고, 뛰며, 끝.';

function c11(genre: Genre, text: string) {
  return analyze(text, genre).spans.filter((s) => s.ruleId === 'C-11');
}

describe('메일 연결어미 쉼표 첫 세 적중 제외', () => {
  it('메일에서는 여덟 번이어도 다섯 번만 S2로 센다', () => {
    const hits = c11('메일', EIGHT);
    expect(hits).toHaveLength(5);
    expect(hits.every((s) => s.severity === 'S2')).toBe(true);
  });

  it('일반에서는 세 번이면 세 번 다 S2로 센다', () => {
    const hits = c11('일반', THREE);
    expect(hits).toHaveLength(3);
    expect(hits.every((s) => s.severity === 'S2')).toBe(true);
    expect(hits.every((s) => s.weight === 2)).toBe(true);
  });

  it('보고서와 논문에서는 세 번이면 세 번 다 S3으로 센다', () => {
    const report = c11('보고서', THREE);
    expect(report).toHaveLength(3);
    expect(report.every((s) => s.severity === 'S3')).toBe(true);
    const paper = c11('논문', THREE);
    expect(paper).toHaveLength(3);
    expect(paper.every((s) => s.severity === 'S3')).toBe(true);
  });

  it('메일 키트만 C-11 첫 세 적중 제외를 적고 다른 키트는 적지 않는다', () => {
    expect(genreKit('메일').createThresholds().patternFirstHitSkip['C-11']).toBe(3);
    expect(genreKit('보고서').createThresholds().patternFirstHitSkip['C-11']).toBeUndefined();
    expect(genreKit('논문').createThresholds().patternFirstHitSkip['C-11']).toBeUndefined();
    expect(genreKit('일반').createThresholds().patternFirstHitSkip['C-11']).toBeUndefined();
    expect(genreKit('메일').createThresholds().patternFirstHitSkip['A-26']).toBeUndefined();
  });

  it('메일에서는 첫 세 적중을 제외하고 뒤 세 번이면 세 번 다 S2로 센다', () => {
    const hits = c11('메일', SIX);
    expect(hits).toHaveLength(3);
    expect(hits.every((s) => s.severity === 'S2')).toBe(true);
  });

  it('메일에서는 세 번이면 첫 세 적중을 모두 제외해 세지 않는다', () => {
    expect(c11('메일', THREE)).toHaveLength(0);
  });
});
