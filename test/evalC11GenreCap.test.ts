import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { genreKit } from '../src/engine/genre';
import type { Genre } from '../src/engine/types';

const THREE = '하고, 먹으며, 자지만, 끝.';
const SIX = '하고, 먹으며, 자지만, 놀고, 쉬며, 일하지만, 끝.';
const EIGHT = '하고, 먹으며, 자지만, 놀고, 쉬며, 일하지만, 걷고, 뛰며, 끝.';

const c11 = (genre: Genre, text: string) => analyze(text, genre).spans.filter((s) => s.ruleId === 'C-11');

describe('일반·메일 연결어미 쉼표 심각도 상한', () => {
  it('일반에서는 여섯 번이어도 첫 적중을 빼고 다섯 번을 S2로 센다', () => {
    const hits = c11('일반', SIX);
    expect(hits).toHaveLength(5);
    expect(hits.every((s) => s.severity === 'S2')).toBe(true);
    expect(hits.every((s) => s.weight === 2)).toBe(true);
  });

  it('메일에서는 여덟 번이어도 첫 세 적중을 빼고 다섯 번을 S2로 센다', () => {
    const hits = c11('메일', EIGHT);
    expect(hits).toHaveLength(5);
    expect(hits.every((s) => s.severity === 'S2')).toBe(true);
    expect(hits.every((s) => s.weight === 2)).toBe(true);
  });

  it('일반에서는 세 번이면 종전대로 S2로 센다', () => {
    expect(c11('일반', THREE).every((s) => s.severity === 'S2')).toBe(true);
  });

  it('메일에서는 여섯 번이면 첫 세 적중을 빼고 세 번을 S2로 센다', () => {
    const hits = c11('메일', SIX);
    expect(hits).toHaveLength(3);
    expect(hits.every((s) => s.severity === 'S2')).toBe(true);
  });

  it('보고서에서는 여섯 번이면 S1으로 센다', () => {
    expect(c11('보고서', SIX).every((s) => s.severity === 'S1')).toBe(true);
  });

  it('논문에서는 여섯 번이면 S3으로 센다', () => {
    expect(c11('논문', SIX).every((s) => s.severity === 'S3')).toBe(true);
  });

  it('일반·메일 키트만 C-11 상한 S2를 적고 보고서·논문 키트는 적지 않는다', () => {
    expect(genreKit('일반').createThresholds().patternSeverityCap['C-11']).toBe('S2');
    expect(genreKit('메일').createThresholds().patternSeverityCap['C-11']).toBe('S2');
    expect(genreKit('보고서').createThresholds().patternSeverityCap['C-11']).toBeUndefined();
    expect(genreKit('논문').createThresholds().patternSeverityCap['C-11']).toBeUndefined();
  });
});
