import { spanKey } from '../prompt/promptBuilder';
import type { AnalysisResult } from './pipeline';
import { computeScore } from './score';
import type { Span } from './types';

export function hiddenSpans(result: Pick<AnalysisResult, 'spans'>, ignored: ReadonlySet<string>): Span[] {
  if (ignored.size === 0) return [];
  return result.spans.filter((span) => ignored.has(spanKey(span)));
}

export function visibleResult(result: AnalysisResult, ignored: ReadonlySet<string>): AnalysisResult {
  if (ignored.size === 0) return result;
  const spans = result.spans.filter((span) => !ignored.has(spanKey(span)));
  if (spans.length === result.spans.length) return result;
  return { ...result, spans, score: computeScore(spans, result.text) };
}
