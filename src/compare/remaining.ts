import type { AnalysisResult } from '../engine/pipeline';
import type { Span } from '../engine/types';

export interface RemainingRule {
  ruleId: string;
  name: string;
  count: number;
}

export function remainingRules(result: AnalysisResult): RemainingRule[] {
  const byRule = new Map<string, RemainingRule>();
  for (const span of result.spans) {
    const current = byRule.get(span.ruleId);
    if (current) current.count++;
    else byRule.set(span.ruleId, { ruleId: span.ruleId, name: span.name, count: 1 });
  }
  return [...byRule.values()].sort((a, b) => b.count - a.count || a.ruleId.localeCompare(b.ruleId));
}

export function remainingSpans(result: AnalysisResult): Span[] {
  return [...result.spans].sort((a, b) => a.start - b.start);
}
