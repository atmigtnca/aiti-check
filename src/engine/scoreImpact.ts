import type { AnalysisResult } from './pipeline';
import { computeScore, type Score } from './score';

export interface RuleImpact {
  ruleId: string;
  name: string;
  count: number;
  points: number;
  after: Score;
  gain: number;
}

export const IMPACT_LIMIT = 3;

interface RuleTotal {
  name: string;
  count: number;
  points: number;
}

export function ruleScoreImpacts(
  result: Pick<AnalysisResult, 'spans' | 'bodyChars'>,
  limit: number = IMPACT_LIMIT,
): RuleImpact[] {
  const totals = new Map<string, RuleTotal>();
  for (const span of result.spans) {
    const current = totals.get(span.ruleId);
    if (current) {
      current.count += 1;
      current.points += span.weight;
    } else {
      totals.set(span.ruleId, { name: span.name, count: 1, points: span.weight });
    }
  }
  const ranked = [...totals.entries()].sort(
    ([leftId, left], [rightId, right]) =>
      right.points - left.points || left.count - right.count || leftId.localeCompare(rightId),
  );
  return ranked.slice(0, limit).map(([ruleId, total]) => {
    const after = scoreAfterFixing(result, [ruleId]);
    return {
      ruleId,
      name: total.name,
      count: total.count,
      points: total.points,
      after,
      gain: Math.round((computeScore(result.spans, result.bodyChars).per100 - after.per100) * 100) / 100,
    };
  });
}

export function scoreAfterFixing(
  result: Pick<AnalysisResult, 'spans' | 'bodyChars'>,
  ruleIds: Iterable<string>,
): Score {
  const fixed = new Set(ruleIds);
  return computeScore(
    result.spans.filter((span) => !fixed.has(span.ruleId)),
    result.bodyChars,
  );
}
