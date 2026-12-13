import type { CheckSummary } from '../history/checkModel';

export const HISTORY_RULE_LIMIT = 5;

export interface HistoryRule {
  readonly ruleId: string;
  readonly name: string;
  readonly count: number;
}

export interface HistoryRuleTally {
  readonly rules: HistoryRule[];
  readonly counts: ReadonlyMap<string, number>;
}

function textOf(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function limitOf(limit: number): number {
  if (!Number.isFinite(limit)) return HISTORY_RULE_LIMIT;
  return Math.max(0, Math.trunc(limit));
}

export function historyRuleTally(records: readonly CheckSummary[], limit = HISTORY_RULE_LIMIT): HistoryRuleTally {
  const byRule = new Map<string, { name: string; count: number }>();
  for (const record of records) {
    if (typeof record !== 'object' || record === null || !Array.isArray(record.topHits)) continue;
    for (const hit of record.topHits) {
      if (typeof hit !== 'object' || hit === null) continue;
      const ruleId = textOf(hit.ruleId);
      if (ruleId === '') continue;
      const label = textOf(hit.label);
      const current = byRule.get(ruleId) ?? { name: label, count: 0 };
      if (current.name === '' && label !== '') current.name = label;
      current.count += 1;
      byRule.set(ruleId, current);
    }
  }
  const counts = new Map<string, number>();
  for (const [ruleId, total] of byRule) counts.set(ruleId, total.count);
  const rules = [...byRule]
    .map(([ruleId, total]) => ({ ruleId, name: total.name, count: total.count }))
    .sort((a, b) => b.count - a.count || a.ruleId.localeCompare(b.ruleId))
    .slice(0, limitOf(limit));
  return { rules, counts };
}
