import type { Span } from '../engine/types';

export type RuleHitCounts = ReadonlyMap<string, number>;
export const NO_RULE_HITS: RuleHitCounts = new Map();

function countOf(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0;
}

export function ruleHitCounts(spans: readonly Span[]): RuleHitCounts {
  const counts = new Map<string, number>();
  for (const span of spans) {
    if (typeof span !== 'object' || span === null) continue;
    const ruleId = typeof span.ruleId === 'string' ? span.ruleId.trim() : '';
    if (ruleId === '') continue;
    counts.set(ruleId, (counts.get(ruleId) ?? 0) + 1);
  }
  return counts;
}

export function totalHits(counts: RuleHitCounts): number {
  let total = 0;
  for (const count of counts.values()) total += countOf(count);
  return total;
}

export function rulesWithHits<T extends { id: string }>(rules: readonly T[], counts: RuleHitCounts): T[] {
  return rules.filter(
    (rule) => typeof rule === 'object' && rule !== null && countOf(counts.get(rule.id)) > 0,
  );
}
