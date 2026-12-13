import { describe, expect, it } from 'vitest';
import { distinctSpans } from '../src/engine/overlaps';
import { analyze } from '../src/engine/pipeline';
import { ruleScoreImpacts, scoreAfterFixing } from '../src/engine/scoreImpact';
import type { Span } from '../src/engine/types';
import { AI_PROSE } from './qualityCorpus';

function span(ruleId: string, start: number, end: number, weight = 1, text = 'x'): Span {
  return { ruleId, source: 'lexicon', name: ruleId, text, weight, prescription: '', start, end };
}

describe('같은 범위 지적을 한 번만 세기', () => {
  it('같은 범위에 두 규칙이 걸리면 무거운 규칙 하나로 센다', () => {
    expect(distinctSpans([span('E-6', 0, 6, 1), span('F-5', 0, 6, 2)]).map((s) => s.ruleId)).toEqual(['F-5']);
  });

  it('한 지적이 다른 지적을 감싸면 넓은 쪽 하나로 센다', () => {
    const kept = distinctSpans([span('E-1', 6, 12), span('D-2', 0, 12)]);
    expect(kept.map((s) => s.ruleId)).toEqual(['D-2']);
  });

  it('일부만 겹치는 지적은 따로 센다', () => {
    const kept = distinctSpans([span('A', 0, 6), span('B', 4, 10)]);
    expect(kept.map((s) => s.ruleId)).toEqual(['A', 'B']);
  });

  it('맞닿은 지적은 따로 센다', () => {
    const kept = distinctSpans([span('A', 0, 5), span('B', 5, 9)]);
    expect(kept.map((s) => s.ruleId)).toEqual(['A', 'B']);
  });

  it('규칙이 다르면 같은 범위의 지적도 결과 목록에는 남는다', () => {
    const result = analyze('이는 디지털 전환의 대표적인 사례라고 할 수 있습니다. 이 방식은 효과적이라고 할 수 있습니다.');
    expect(result.spans.map((s) => s.ruleId).sort()).toEqual(['D-1', 'D-1', 'WEB-078', 'WEB-078']);
  });

  it('같은 범위를 두 규칙이 나눠 걸어도 점수는 한 번만 오른다', () => {
    const result = analyze('이는 디지털 전환의 대표적인 사례라고 할 수 있습니다. 이 방식은 효과적이라고 할 수 있습니다.');
    expect(result.score.total).toBe(6);
  });

  it('점수는 지적마다 한 번씩 더한 값과 같다', () => {
    for (const text of AI_PROSE) {
      const result = analyze(text);
      expect(result.score.total).toBe(distinctSpans(result.spans).reduce((sum, s) => sum + s.weight, 0));
    }
  });
});

describe('겹친 지적과 점수 상세', () => {
  it('규칙별 감점 합이 점수와 같다', () => {
    const result = analyze(AI_PROSE[0]);
    const impactSum = ruleScoreImpacts(result, 20).reduce((sum, impact) => sum + impact.points, 0);
    expect(impactSum).toBe(result.score.total);
  });

  it('감싸인 규칙은 감점 목록에서 빠진다', () => {
    const result = analyze(AI_PROSE[0]);
    expect(ruleScoreImpacts(result, 20).map((impact) => impact.ruleId)).not.toContain('E-1');
  });

  it('한 규칙을 고친 뒤 점수가 다시 계산한 점수와 같다', () => {
    const result = analyze(AI_PROSE[0]);
    const [top] = ruleScoreImpacts(result);
    expect(scoreAfterFixing(result, [top.ruleId])).toEqual(top.after);
  });

  it('감싸인 지적만 고쳐도 점수는 그대로다', () => {
    const result = analyze(AI_PROSE[0]);
    expect(scoreAfterFixing(result, ['E-1'])).toEqual(result.score);
  });
});
