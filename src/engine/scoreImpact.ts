import { distinctSpans } from './overlaps';
import type { AnalysisResult } from './pipeline';
import { GRADE_LIMITS, type Grade, type Score, computeScore, gradeGap } from './score';
import type { Span } from './types';

export interface RuleImpact {
  ruleId: string;
  name: string;
  count: number;
  points: number;
  after: Score;
  gain: number;
}

export const IMPACT_LIMIT = 3;
export const PLAN_RULE_LIMIT = 3;

export interface GradePlanRule {
  ruleId: string;
  name: string;
  hits: number;
}

export interface GradePlan {
  grade: Grade;
  points: number;
  hits: number;
  weight: number;
  rules: GradePlanRule[];
}

export function nextGradePlan(result: {
  spans: readonly Pick<Span, 'ruleId' | 'name' | 'weight' | 'start' | 'end'>[];
  bodyChars: number;
  score: Score;
}): GradePlan | null {
  const gap = gradeGap(result.score);
  if (gap === null) return null;
  const limit = gap.grade === '보통' ? GRADE_LIMITS.mid : GRADE_LIMITS.low;
  const ordered = distinctSpans(result.spans).sort((left, right) => right.weight - left.weight);
  let removed = 0;
  for (let count = 1; count <= ordered.length; count += 1) {
    removed += ordered[count - 1].weight;
    const per100 = Math.round(((result.score.total - removed) / result.bodyChars) * 10000) / 100;
    if (per100 >= limit) continue;
    const rules = new Map<string, GradePlanRule>();
    for (const span of ordered.slice(0, count)) {
      const current = rules.get(span.ruleId);
      if (current) current.hits += 1;
      else rules.set(span.ruleId, { ruleId: span.ruleId, name: span.name, hits: 1 });
    }
    return { grade: gap.grade, points: gap.points, hits: count, weight: removed, rules: [...rules.values()].slice(0, PLAN_RULE_LIMIT) };
  }
  return null;
}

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
  for (const span of distinctSpans(result.spans)) {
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
      gain: Math.round((computeScore(distinctSpans(result.spans), result.bodyChars).per100 - after.per100) * 100) / 100,
    };
  });
}

export function scoreAfterFixing(
  result: Pick<AnalysisResult, 'spans' | 'bodyChars'>,
  ruleIds: Iterable<string>,
): Score {
  const fixed = new Set(ruleIds);
  return computeScore(
    distinctSpans(result.spans.filter((span) => !fixed.has(span.ruleId))),
    result.bodyChars,
  );
}
