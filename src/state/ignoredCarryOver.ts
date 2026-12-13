import type { AnalysisResult } from '../engine/pipeline';
import type { Span } from '../engine/types';
import { spanKey } from '../prompt/promptBuilder';

type Spot = Pick<Span, 'ruleId' | 'text'>;

function spotKey(spot: Spot, sentence: string): string {
  return `${spot.ruleId}\u0000${spot.text}\u0000${sentence}`;
}

function ignoredOrdinals(previous: AnalysisResult, ignored: ReadonlySet<string>): Map<string, Set<number>> {
  const seen = new Map<string, number>();
  const marked = new Map<string, Set<number>>();
  for (const sentence of previous.doc.sentences()) {
    for (const span of sentence.spans()) {
      const key = spotKey(span, sentence.text);
      const ordinal = seen.get(key) ?? 0;
      seen.set(key, ordinal + 1);
      if (!ignored.has(spanKey(span))) continue;
      const ordinals = marked.get(key) ?? new Set<number>();
      ordinals.add(ordinal);
      marked.set(key, ordinals);
    }
  }
  return marked;
}

export function carryIgnored(
  previous: AnalysisResult | null,
  next: AnalysisResult,
  ignored: ReadonlySet<string>,
): Set<string> {
  const carried = new Set<string>();
  if (previous === null || ignored.size === 0) return carried;
  const marked = ignoredOrdinals(previous, ignored);
  if (marked.size === 0) return carried;
  const seen = new Map<string, number>();
  for (const sentence of next.doc.sentences()) {
    for (const span of sentence.spans()) {
      const key = spotKey(span, sentence.text);
      const ordinal = seen.get(key) ?? 0;
      seen.set(key, ordinal + 1);
      if (marked.get(key)?.has(ordinal)) carried.add(spanKey(span));
    }
  }
  return carried;
}
