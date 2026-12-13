import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { genreKit } from '../src/engine/genre';
import type { Genre } from '../src/engine/types';

const THREE = '하고, 먹으며, 자지만, 끝.';
const FOUR = '하고, 먹으며, 자지만, 놀고, 끝.';
const FIVE = '하고, 먹으며, 자지만, 놀고, 쉬며, 끝.';
const SIX = '하고, 먹으며, 자지만, 놀고, 쉬며, 일하지만, 끝.';

const c11 = (genre: Genre, text: string) => analyze(text, genre).spans.filter((s) => s.ruleId === 'C-11');

describe('보고서 연결어미 쉼표 소량 강등', () => {
  it('보고서에서는 세 번이면 S3으로 가볍게 센다', () => {
    const hits = c11('보고서', THREE);
    expect(hits).toHaveLength(3);
    expect(hits.every((s) => s.severity === 'S3')).toBe(true);
    expect(hits.every((s) => s.weight === 1)).toBe(true);
  });

  it('보고서에서는 네 번이면 S3으로 가볍게 센다', () => {
    const hits = c11('보고서', FOUR);
    expect(hits).toHaveLength(4);
    expect(hits.every((s) => s.severity === 'S3')).toBe(true);
  });

  it('보고서에서는 다섯 번이면 S2로 종전대로 센다', () => {
    const hits = c11('보고서', FIVE);
    expect(hits).toHaveLength(5);
    expect(hits.every((s) => s.severity === 'S2')).toBe(true);
    expect(hits.every((s) => s.weight === 2)).toBe(true);
  });

  it('보고서에서는 여섯 번이면 S1으로 종전대로 센다', () => {
    expect(c11('보고서', SIX).every((s) => s.severity === 'S1')).toBe(true);
  });

  it('일반에서는 세 번이면 S2로 종전대로 센다', () => {
    expect(c11('일반', THREE).every((s) => s.severity === 'S2')).toBe(true);
  });

  it('보고서 키트만 소량 강등 문턱을 적고 다른 키트는 적지 않는다', () => {
    expect(genreKit('보고서').createThresholds().patternSeverityStepDownWhenAtMost['C-11']).toEqual({ atMost: 4, steps: 1 });
    expect(genreKit('일반').createThresholds().patternSeverityStepDownWhenAtMost['C-11']).toBeUndefined();
    expect(genreKit('메일').createThresholds().patternSeverityStepDownWhenAtMost['C-11']).toBeUndefined();
    expect(genreKit('논문').createThresholds().patternSeverityStepDownWhenAtMost['C-11']).toBeUndefined();
  });
});
