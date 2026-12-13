import { distinctSpans } from './overlaps';
import type { Severity, Span } from './types';

export interface RuleFrequency {
  ruleId: string;
  name: string;
  count: number;
  severity?: Severity;
}

export function repeatedRules(spans: readonly Span[]): RuleFrequency[] {
  const byRule = new Map<string, RuleFrequency>();
  for (const span of distinctSpans(spans)) {
    const current = byRule.get(span.ruleId);
    if (current) current.count++;
    else byRule.set(span.ruleId, { ruleId: span.ruleId, name: span.name, count: 1, severity: span.severity });
  }
  return [...byRule.values()]
    .filter((rule) => rule.count > 1)
    .sort((a, b) => b.count - a.count || a.ruleId.localeCompare(b.ruleId));
}
