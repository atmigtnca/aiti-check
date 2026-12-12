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

export function historyRuleTally(records: readonly CheckSummary[], limit = HISTORY_RULE_LIMIT): HistoryRuleTally {
  const byRule = new Map<string, { name: string; count: number }>();
  for (const record of records) {
    for (const hit of record.topHits) {
      const current = byRule.get(hit.ruleId) ?? { name: hit.label, count: 0 };
      current.count += 1;
      byRule.set(hit.ruleId, current);
    }
  }
  const counts = new Map<string, number>();
  for (const [ruleId, total] of byRule) counts.set(ruleId, total.count);
  const rules = [...byRule]
    .map(([ruleId, total]) => ({ ruleId, name: total.name, count: total.count }))
    .sort((a, b) => b.count - a.count || a.ruleId.localeCompare(b.ruleId))
    .slice(0, limit);
  return { rules, counts };
}
