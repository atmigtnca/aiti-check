import type { AnalysisResult } from '../engine/pipeline';
import type { Span } from '../engine/types';

export interface RemainingRule {
  ruleId: string;
  name: string;
  count: number;
}

export function hasRemaining(result: AnalysisResult): boolean {
  return result.spans.length > 0 || result.warnings.length > 0;
}

export function remainingLine(result: AnalysisResult, ignoredCount = 0): string {
  const rules = remainingRules(result);
  const warnings = result.warnings;
  const warningNames = warnings.map((warning) => warning.name).join(' · ');
  const ignoredPart = ignoredCount > 0 ? ` · 무시한 지적 ${ignoredCount}곳 뺌` : '';
  if (rules.length > 0) {
    const warningPart = warnings.length > 0 ? ` · 문서 경고 ${warnings.length}건 · ${warningNames}` : '';
    return `남은 걸린 곳 ${result.spans.length}개 · ${rules.map((rule) => `${rule.ruleId} ${rule.name} ${rule.count}회`).join(' · ')}${warningPart}${ignoredPart}`;
  }
  if (warnings.length > 0) {
    return `문장별 지적은 없지만 문서 경고 ${warnings.length}건이 남았습니다. · ${warningNames}${ignoredPart}`;
  }
  if (ignoredCount > 0) return '남은 AI 티를 모두 무시했습니다. 무시한 지적은 프롬프트와 복사문에서 빠집니다.';
  return '고친 글에 남은 AI 티가 없습니다.';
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
