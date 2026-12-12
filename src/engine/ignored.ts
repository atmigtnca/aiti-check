import { spanKey } from '../prompt/promptBuilder';
import type { AnalysisResult } from './pipeline';
import { computeScore } from './score';

export function visibleResult(result: AnalysisResult, ignored: ReadonlySet<string>): AnalysisResult {
  if (ignored.size === 0) return result;
  const spans = result.spans.filter((span) => !ignored.has(spanKey(span)));
  if (spans.length === result.spans.length) return result;
  return { ...result, spans, score: computeScore(spans, result.text) };
}
