import type { AnalysisResult } from '../engine/pipeline';
import { spanKey } from '../prompt/promptBuilder';
import type { Span } from '../engine/types';

interface IgnoredSpan {
  ruleId: string;
  expression: string;
  sentence: string;
}

function locatedIgnored(previous: AnalysisResult, ignored: ReadonlySet<string>): IgnoredSpan[] {
  const found: IgnoredSpan[] = [];
  for (const sentence of previous.doc.sentences()) {
    for (const span of sentence.spans()) {
      if (ignored.has(spanKey(span))) {
        found.push({ ruleId: span.ruleId, expression: span.text, sentence: sentence.text });
      }
    }
  }
  return found;
}

function sameSpot(span: Span, sentence: string, located: IgnoredSpan): boolean {
  return located.ruleId === span.ruleId && located.expression === span.text && located.sentence === sentence;
}

export function carryIgnored(
  previous: AnalysisResult | null,
  next: AnalysisResult,
  ignored: ReadonlySet<string>,
): Set<string> {
  const carried = new Set<string>();
  if (previous === null || ignored.size === 0) return carried;
  const located = locatedIgnored(previous, ignored);
  if (located.length === 0) return carried;
  for (const sentence of next.doc.sentences()) {
    for (const span of sentence.spans()) {
      if (located.some((item) => sameSpot(span, sentence.text, item))) carried.add(spanKey(span));
    }
  }
  return carried;
}
