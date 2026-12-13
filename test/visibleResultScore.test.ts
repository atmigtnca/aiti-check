import { describe, expect, it } from 'vitest';
import { visibleResult } from '../src/engine/ignored';
import { distinctSpans } from '../src/engine/overlaps';
import { analyze, type AnalysisResult } from '../src/engine/pipeline';
import { fixItemsFrom, spanKey } from '../src/prompt/promptBuilder';
import { AI_BLOG_PROSE, AI_FORMULA_PROSE, AI_HEDGE_PROSE, AI_PROSE, HUMAN_PROSE } from './qualityCorpus';

const OVERLAP_TEXT = '현대 사회에서 매우 중요한 역할을 합니다. 혁신적인 솔루션을 활용하여 효율성을 극대화할 수 있습니다.';
const CORPUS = [...AI_PROSE, ...AI_BLOG_PROSE, ...AI_FORMULA_PROSE, ...AI_HEDGE_PROSE, ...HUMAN_PROSE, OVERLAP_TEXT];

function countedPoints(result: AnalysisResult, ignored: ReadonlySet<string>): number {
  return distinctSpans(result.spans.filter((span) => !ignored.has(spanKey(span)))).reduce((sum, span) => sum + span.weight, 0);
}

describe('무시 반영 점수', () => {
  it('겹친 지적 중 하나를 무시해도 남은 대표 지적 점수만 센다', () => {
    const result = analyze(OVERLAP_TEXT);
    expect(result.spans.length).toBeGreaterThan(1);
    for (const span of result.spans) {
      const ignored = new Set([spanKey(span)]);
      const adjusted = visibleResult(result, ignored);
      expect(adjusted.score.total, spanKey(span)).toBe(countedPoints(result, ignored));
      expect(adjusted.score.total, spanKey(span)).toBe(fixItemsFrom(result, ignored).reduce((sum, item) => sum + item.points, 0));
    }
  });

  it('대표가 아닌 겹친 지적을 무시해도 점수는 바뀌지 않는다', () => {
    const result = analyze(OVERLAP_TEXT);
    const leaders = new Set(distinctSpans(result.spans).map(spanKey));
    const hidden = result.spans.filter((span) => !leaders.has(spanKey(span)));
    expect(hidden.length).toBeGreaterThan(0);
    for (const span of hidden) {
      const adjusted = visibleResult(result, new Set([spanKey(span)]));
      expect(adjusted.score, spanKey(span)).toEqual(result.score);
      expect(adjusted.spans).toHaveLength(result.spans.length - 1);
    }
  });

  it('표본 글 전체에서 무시한 지적을 빼고 다시 센 점수가 대표 합계와 같다', () => {
    for (const text of CORPUS) {
      const result = analyze(text);
      for (const span of result.spans) {
        const ignored = new Set([spanKey(span)]);
        expect(visibleResult(result, ignored).score.total, text.slice(0, 24)).toBe(countedPoints(result, ignored));
      }
      const everyOther = new Set(result.spans.filter((_, index) => index % 2 === 0).map(spanKey));
      if (everyOther.size > 0) {
        expect(visibleResult(result, everyOther).score.total, text.slice(0, 24)).toBe(countedPoints(result, everyOther));
      }
    }
  });
});
