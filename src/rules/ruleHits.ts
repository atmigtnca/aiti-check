import type { Span } from '../engine/types';

export type RuleHitCounts = ReadonlyMap<string, number>;
export const NO_RULE_HITS: RuleHitCounts = new Map();

export function ruleHitCounts(spans: readonly Span[]): RuleHitCounts {
  const counts = new Map<string, number>();
  for (const span of spans) counts.set(span.ruleId, (counts.get(span.ruleId) ?? 0) + 1);
  return counts;
}

export function totalHits(counts: RuleHitCounts): number {
  let total = 0;
  for (const count of counts.values()) total += count;
  return total;
}

export function rulesWithHits<T extends { id: string }>(rules: readonly T[], counts: RuleHitCounts): T[] {
  return rules.filter((rule) => (counts.get(rule.id) ?? 0) > 0);
}
