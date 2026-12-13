import { describe, expect, it } from 'vitest';
import { compare } from '../src/compare/engineCompare';
import { compareDigest } from '../src/compare/compareDigest';
import { comparisonImproved, visibleComparison } from '../src/compare/visibleComparison';
import { analyze } from '../src/engine/pipeline';
import { spanKey } from '../src/prompt/promptBuilder';

const BEFORE = '결론적으로 매우 중요한 역할을 합니다. 다양한 관점에서 종합적으로 살펴볼 필요가 있습니다.';
const AFTER =
  '현대 사회에서 혁신적인 솔루션을 활용하여 효율성을 극대화할 수 있습니다. 결론적으로 매우 중요한 역할을 합니다. 다양한 관점에서 종합적으로 살펴볼 필요가 있습니다.';

describe('무시 반영 비교 객체', () => {
  it('전부 무시하면 원본 판정과 점수 차가 무시 반영 값으로 바뀐다', () => {
    const comparison = compare(BEFORE, AFTER, '일반');
    expect(comparison.improved).toBe(false);
    expect(comparison.scoreDelta).toBe(1.11);
    const ignored = new Set(comparison.after.spans.map(spanKey));
    const shown = visibleComparison(comparison, ignored);
    expect(shown.after.spans).toEqual([]);
    expect(shown.scoreDelta).toBe(-10);
    expect(shown.improved).toBe(true);
    expect(shown.added).toEqual([]);
    expect(shown.reduced.reduce((sum, delta) => sum + delta.before - delta.after, 0)).toBe(
      comparison.before.spans.length,
    );
    expect(compareDigest(comparison, ignored)).toContain('판정: 개선');
  });

  it('무시가 비었거나 낡은 키만 있으면 원본 객체를 그대로 돌려준다', () => {
    const comparison = compare(BEFORE, AFTER, '일반');
    expect(visibleComparison(comparison)).toBe(comparison);
    expect(visibleComparison(comparison, new Set(['X-999:0:1']))).toBe(comparison);
  });

  it('규칙 하나를 무시하면 증감 항목이 보이는 개수를 센다', () => {
    const comparison = compare(BEFORE, AFTER, '일반');
    const ruleId = comparison.after.spans[0].ruleId;
    const ignored = new Set(comparison.after.spans.filter((span) => span.ruleId === ruleId).map(spanKey));
    const shown = visibleComparison(comparison, ignored);
    expect(shown.after.spans.length).toBe(comparison.after.spans.length - ignored.size);
    expect(shown.after.spans.some((span) => span.ruleId === ruleId)).toBe(false);
    expect(shown.added.some((delta) => delta.ruleId === ruleId)).toBe(false);
    expect(shown.scoreDelta).toBe(
      Math.round((shown.after.score.per100 - comparison.before.score.per100) * 100) / 100,
    );
    for (const delta of shown.added) {
      expect(delta.ruleId).not.toBe(ruleId);
      expect(delta.after).toBe(shown.after.spans.filter((span) => span.ruleId === delta.ruleId).length);
    }
  });

  it('복사문 판정 줄과 객체 판정이 무시 조합마다 같다', () => {
    const comparison = compare(BEFORE, AFTER, '일반');
    const first = comparison.after.spans[0];
    const ignoredSets: ReadonlySet<string>[] = [
      new Set(),
      new Set(comparison.after.spans.map(spanKey)),
      new Set([spanKey(first)]),
      new Set(comparison.after.spans.filter((span) => span.ruleId === first.ruleId).map(spanKey)),
    ];
    for (const ignored of ignoredSets) {
      const shown = visibleComparison(comparison, ignored);
      const verdict = compareDigest(comparison, ignored).split('\n')[2];
      expect(verdict).toBe(shown.improved ? '판정: 개선' : '판정: 개선으로 보지 않음');
    }
  });

  it('숫자가 바뀌어 의미 변경 의심이 있으면 전부 무시해도 개선으로 보지 않는다', () => {
    const comparison = compare(
      `${BEFORE} 2024년 예산은 3억 원이었다.`,
      `${AFTER} 2025년 예산은 3억 원이었다.`,
      '일반',
    );
    expect(comparison.meaningChanges.length).toBeGreaterThan(0);
    const shown = visibleComparison(comparison, new Set(comparison.after.spans.map(spanKey)));
    expect(shown.after.spans).toEqual([]);
    expect(shown.improved).toBe(false);
  });

  it('점수가 같고 문서 경고만 줄면 개선으로 본다', () => {
    const before = analyze(
      '자료를 제출해야 합니다. 검토를 마쳐야 합니다. 확인을 받아야 합니다. 보고를 드려야 합니다.',
      '일반',
    );
    const after = analyze('자료를 냈고요. 검토는 마쳤어요. 확인을 받았다. 보고를 드렸지요.', '일반');
    expect(after.score.per100).toBe(before.score.per100);
    expect(after.warnings.length).toBeLessThan(before.warnings.length);
    expect(comparisonImproved(before, after, [])).toBe(true);
    expect(comparisonImproved(after, before, [])).toBe(false);
  });
});
