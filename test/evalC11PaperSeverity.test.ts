import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { genreKit } from '../src/engine/genre';
import type { Genre } from '../src/engine/types';

const THREE = '하고, 먹으며, 자지만, 끝.';
const SIX = '하고, 먹으며, 자지만, 놀고, 쉬며, 일하지만, 끝.';

const c11 = (genre: Genre, text: string) => analyze(text, genre).spans.filter((s) => s.ruleId === 'C-11');

describe('논문 연결어미 쉼표 심각도 강등', () => {
  it('논문에서는 세 번이면 S3로 한 단계 낮게 센다', () => {
    const hits = c11('논문', THREE);
    expect(hits).toHaveLength(3);
    expect(hits.every((s) => s.severity === 'S3')).toBe(true);
    expect(hits.every((s) => s.weight === 1)).toBe(true);
  });

  it('논문에서는 여섯 번이면 S3로 두 단계 낮게 센다', () => {
    const hits = c11('논문', SIX);
    expect(hits).toHaveLength(6);
    expect(hits.every((s) => s.severity === 'S3')).toBe(true);
    expect(hits.every((s) => s.weight === 1)).toBe(true);
  });

  it('논문에서는 여덟 번이면 S3로 두 단계 낮게 센다', () => {
    const hits = c11('논문', '하고, 먹으며, 자지만, 놀고, 쉬며, 일하지만, 걷고, 뛰며, 끝.');
    expect(hits).toHaveLength(8);
    expect(hits.every((s) => s.severity === 'S3')).toBe(true);
    expect(hits.every((s) => s.weight === 1)).toBe(true);
  });

  it('보고서에서는 세 번이면 S3으로 가볍게 세고 여섯 번이면 S1으로 센다', () => {
    expect(c11('보고서', THREE).every((s) => s.severity === 'S3')).toBe(true);
    expect(c11('보고서', SIX).every((s) => s.severity === 'S1')).toBe(true);
  });

  it('일반과 메일에서는 여섯 번이어도 S2로 센다', () => {
    for (const genre of ['일반', '메일'] as const) {
      expect(c11(genre, THREE).every((s) => s.severity === 'S2')).toBe(true);
      expect(c11(genre, SIX).every((s) => s.severity === 'S2')).toBe(true);
    }
  });

  it('논문 키트만 C-11 강등 두 단계를 적고 다른 키트는 적지 않는다', () => {
    expect(genreKit('논문').createThresholds().patternSeverityStepDown['C-11']).toBe(2);
    expect(genreKit('일반').createThresholds().patternSeverityStepDown['C-11']).toBeUndefined();
    expect(genreKit('보고서').createThresholds().patternSeverityStepDown['C-11']).toBeUndefined();
    expect(genreKit('메일').createThresholds().patternSeverityStepDown['C-11']).toBeUndefined();
  });
});
