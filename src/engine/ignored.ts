import { spanKey } from '../prompt/promptBuilder';
import { distinctSpans } from './overlaps';
import type { AnalysisResult } from './pipeline';
import { computeScore } from './score';
import type { Span } from './types';

export function hiddenSpans(result: Pick<AnalysisResult, 'spans'>, ignored: ReadonlySet<string>): Span[] {
  if (ignored.size === 0) return [];
  return result.spans.filter((span) => ignored.has(spanKey(span)));
}

export function ignoringRule(ignored: ReadonlySet<string>, spans: readonly Span[], ruleId: string): ReadonlySet<string> {
  const next = new Set(ignored);
  for (const span of spans) if (span.ruleId === ruleId) next.add(spanKey(span));
  return next;
}

export function visibleResult(result: AnalysisResult, ignored: ReadonlySet<string>): AnalysisResult {
  if (ignored.size === 0) return result;
  const spans = result.spans.filter((span) => !ignored.has(spanKey(span)));
  if (spans.length === result.spans.length) return result;
  return { ...result, spans, score: computeScore(distinctSpans(spans), result.bodyChars) };
}
