import { visibleResult } from '../engine/ignored';
import type { AnalysisResult } from '../engine/pipeline';
import type { Span } from '../engine/types';
import { spanKey } from '../prompt/promptBuilder';
import { warningDeltas, type Comparison, type MeaningChange, type RuleDelta } from './compare';

interface VerdictSide {
  score: { per100: number };
  spans: readonly Span[];
  warnings: readonly unknown[];
}

export function comparisonImproved(before: VerdictSide, after: VerdictSide, meaningChanges: readonly MeaningChange[]): boolean {
  if (meaningChanges.length > 0) return false;
  const scoreDelta = Math.round((after.score.per100 - before.score.per100) * 100) / 100;
  if (scoreDelta < 0) return true;
  if (scoreDelta > 0) return false;
  return after.warnings.length - before.warnings.length < 0 && after.spans.length - before.spans.length <= 0;
}

interface RuleCount {
  name: string;
  count: number;
}

function countByRule(spans: readonly Span[]): Map<string, RuleCount> {
  const counts = new Map<string, RuleCount>();
  for (const span of spans) {
    const current = counts.get(span.ruleId);
    if (current) current.count += 1;
    else counts.set(span.ruleId, { name: span.name, count: 1 });
  }
  return counts;
}

function ruleDeltas(before: AnalysisResult, after: AnalysisResult): RuleDelta[] {
  const beforeCounts = countByRule(before.spans);
  const afterCounts = countByRule(after.spans);
  return [...new Set([...beforeCounts.keys(), ...afterCounts.keys()])].map((ruleId) => ({
    ruleId,
    name: (beforeCounts.get(ruleId) ?? afterCounts.get(ruleId)!).name,
    before: beforeCounts.get(ruleId)?.count ?? 0,
    after: afterCounts.get(ruleId)?.count ?? 0,
  }));
}

export function visibleComparison(comparison: Comparison, ignored: ReadonlySet<string> = new Set()): Comparison {
  const after = visibleResult(comparison.after, ignored);
  if (after === comparison.after) return comparison;
  const deltas = ruleDeltas(comparison.before, after);
  const visibleRuleIds = new Set(after.spans.map((span) => span.ruleId));
  const ignoredRuleIds = new Set(
    comparison.after.spans
      .filter((span) => ignored.has(spanKey(span)) && !visibleRuleIds.has(span.ruleId))
      .map((span) => span.ruleId),
  );
  return {
    ...comparison,
    after,
    reduced: deltas.filter((delta) => delta.after < delta.before),
    added: deltas.filter((delta) => delta.after > delta.before),
    scoreDelta: Math.round((after.score.per100 - comparison.before.score.per100) * 100) / 100,
    warningDeltas: warningDeltas(comparison.before.warnings, after.warnings),
    newRestoreTells: comparison.newRestoreTells.filter((tell) => !ignoredRuleIds.has(tell.ruleId)),
    improved: comparisonImproved(comparison.before, after, comparison.meaningChanges),
  };
}
