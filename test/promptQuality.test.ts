import { describe, expect, it } from 'vitest';
import { compare } from '../src/compare/engineCompare';
import { analyze } from '../src/engine/pipeline';
import { rewritePrompt } from '../src/prompt/rewritePrompt';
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

  it('표본마다 프롬프트가 원문의 모든 처방을 담는다', () => {
    for (const sample of PROMPT_QUALITY_SAMPLES) {
      const result = analyze(sample.ai, '일반');
      const prompt = rewritePrompt(result);
      for (const span of result.spans) {
        const prescription = span.prescription.trim();
        if (prescription) expect(prompt, sample.label).toContain(prescription);
      }
      for (const warning of result.warnings) expect(prompt, sample.label).toContain(warning.name);
    }
  });

  it('표본이 여러 규칙 집합을 덮는다', () => {
    const covered = new Set(PROMPT_QUALITY_SAMPLES.flatMap((sample) => [...analyze(sample.ai, '일반').spans.map((span) => span.ruleId), ...analyze(sample.ai, '보고서').spans.map((span) => span.ruleId)]));
    expect(covered.size).toBeGreaterThanOrEqual(20);
  });

  it('표본 편의 원문은 모두 걸린 곳이 있고 평균 점수가 3점을 넘는다', () => {
    expect(measured).toHaveLength(PROMPT_QUALITY_SAMPLES.length);
    const original = PROMPT_QUALITY_SAMPLES.map((sample) => analyze(sample.ai, '보고서'));
    for (const [index, result] of original.entries()) {
      expect(result.spans.length, PROMPT_QUALITY_SAMPLES[index].label).toBeGreaterThan(0);
    }
    const average = original.reduce((sum, result) => sum + result.score.per100, 0) / original.length;
    expect(average).toBeGreaterThan(3);
  });

  it('표본 고친 글 평균 점수는 0.5점 아래다', () => {
    const average = measured.reduce((sum, { comparison }) => sum + comparison.after.score.per100, 0) / measured.length;
    expect(average).toBeLessThan(0.5);
  });
});
