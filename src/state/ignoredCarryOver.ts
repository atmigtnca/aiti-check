import type { AnalysisResult } from '../engine/pipeline';
import type { Span } from '../engine/types';
import { spanKey } from '../prompt/promptBuilder';

type Spot = Pick<Span, 'ruleId' | 'text'>;

function spotKey(spot: Spot, sentence: string): string {
  return `${spot.ruleId}\u0000${spot.text}\u0000${sentence}`;
}

function isSpot(span: unknown): span is Span {
  if (span === null || typeof span !== 'object') return false;
  const candidate = span as Record<string, unknown>;
  return (
    typeof candidate.ruleId === 'string' &&
    typeof candidate.text === 'string' &&
    typeof candidate.start === 'number' &&
    Number.isFinite(candidate.start) &&
    typeof candidate.end === 'number' &&
    Number.isFinite(candidate.end)
  );
}

function sentencesOf(result: AnalysisResult | null | undefined): readonly { text: string; spans: () => readonly Span[] }[] {
  try {
    const sentences = result?.doc?.sentences() as unknown;
    if (!Array.isArray(sentences)) return [];
    return sentences.filter((sentence) => {
      const candidate = sentence as { text?: unknown; spans?: unknown } | null;
      return candidate !== null && typeof candidate.text === 'string' && typeof candidate.spans === 'function';
    }) as { text: string; spans: () => readonly Span[] }[];
  } catch {
    return [];
  }
}

function spansOf(sentence: { text: string; spans: () => readonly Span[] }): readonly Span[] {
  try {
    const spans = sentence.spans() as unknown;
    if (!Array.isArray(spans)) return [];
    return spans.filter(isSpot);
  } catch {
    return [];
  }
}

function ignoredOrdinals(previous: AnalysisResult, ignored: ReadonlySet<string>): Map<string, Set<number>> {
  const seen = new Map<string, number>();
  const marked = new Map<string, Set<number>>();
  for (const sentence of sentencesOf(previous)) {
    for (const span of spansOf(sentence)) {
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
  if (previous === null || previous === undefined || !next) return carried;
  if (!ignored || typeof ignored.has !== 'function' || typeof ignored.size !== 'number' || ignored.size === 0) return carried;
  const marked = ignoredOrdinals(previous, ignored);
  if (marked.size === 0) return carried;
  const seen = new Map<string, number>();
  for (const sentence of sentencesOf(next)) {
    for (const span of spansOf(sentence)) {
      const key = spotKey(span, sentence.text);
      const ordinal = seen.get(key) ?? 0;
      seen.set(key, ordinal + 1);
      if (marked.get(key)?.has(ordinal)) carried.add(spanKey(span));
    }
  }
  return carried;
}
