import { describe, expect, it } from 'vitest';
import { compare } from '../src/compare/compare';
import { analyze } from '../src/engine/pipeline';
import { PROMPT_QUALITY_SAMPLES } from './promptQualityCorpus';

const measured = PROMPT_QUALITY_SAMPLES.map((sample) => ({ sample, comparison: compare(sample.ai, sample.revised, '일반') }));

describe('고정 표본으로 잰 고쳐 쓰기 결과', () => {
  it('표본마다 고친 글의 점수가 원문의 절반 아래로 내려간다', () => {
    for (const { sample, comparison } of measured) {
      expect(comparison.after.score.per100, sample.label).toBeLessThanOrEqual(comparison.before.score.per100 / 2);
    }
  });

  it('표본마다 원문의 지적이 고친 글에서 모두 사라진다', () => {
    for (const { sample, comparison } of measured) {
      expect(comparison.after.spans.map((span) => span.ruleId), sample.label).toEqual([]);
    }
  });

  it('고친 글에서 숫자·인용·말투가 바뀌었다는 의심이 없다', () => {
    for (const { sample, comparison } of measured) {
      expect(comparison.meaningChanges, sample.label).toEqual([]);
    }
  });

  it('고친 글에 새 AI 티가 생기지 않고 개선으로 판정된다', () => {
    for (const { sample, comparison } of measured) {
      expect(comparison.newRestoreTells, sample.label).toEqual([]);
      expect(comparison.improved, sample.label).toBe(true);
    }
  });

  it('표본 다섯 편의 원문은 모두 걸린 곳이 있고 평균 점수가 3점을 넘는다', () => {
    expect(measured).toHaveLength(5);
    const original = PROMPT_QUALITY_SAMPLES.map((sample) => analyze(sample.ai, '일반'));
    for (const [index, result] of original.entries()) {
      expect(result.spans.length, PROMPT_QUALITY_SAMPLES[index].label).toBeGreaterThan(0);
    }
    const average = original.reduce((sum, result) => sum + result.score.per100, 0) / original.length;
    expect(average).toBeGreaterThan(3);
  });

  it('표본 다섯 편의 고친 글 평균 점수는 0.5점 아래다', () => {
    const average = measured.reduce((sum, { comparison }) => sum + comparison.after.score.per100, 0) / measured.length;
    expect(average).toBeLessThan(0.5);
  });
});
