import type { Span } from '../engine/types';
import { spanKey } from '../prompt/promptBuilder';

export interface HitSegment {
  span: Span;
  start: number;
  end: number;
  covers: readonly Span[];
}

export function orderedHitSpans(spans: readonly Span[], ignored: ReadonlySet<string> = new Set()): Span[] {
  const seen = new Set<string>();
  return spans
    .filter((span) => !ignored.has(spanKey(span)))
    .filter((span) => {
      const key = spanKey(span);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((left, right) => left.start - right.start || right.end - left.end || left.ruleId.localeCompare(right.ruleId));
}

function stronger(candidate: Span, current: Span): boolean {
  if (candidate.weight !== current.weight) return candidate.weight > current.weight;
  if (candidate.start !== current.start) return candidate.start < current.start;
  if (candidate.end !== current.end) return candidate.end > current.end;
  return candidate.ruleId < current.ruleId;
}

export function hitSegments(spans: readonly Span[], start: number, end: number): HitSegment[] {
  const clipped = spans
    .map((span) => ({ span, start: Math.max(span.start, start), end: Math.min(span.end, end) }))
    .filter((item) => item.start < item.end);
  const points = [...new Set(clipped.flatMap((item) => [item.start, item.end]))].sort((a, b) => a - b);
  const segments: HitSegment[] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const from = points[i];
    const to = points[i + 1];
    const covers = clipped.filter((item) => item.start <= from && item.end >= to).map((item) => item.span);
    if (covers.length === 0) continue;
    const span = covers.reduce((best, next) => (stronger(next, best) ? next : best));
    const previous = segments[segments.length - 1];
    if (previous && previous.span === span && previous.end === from) {
      segments[segments.length - 1] = {
        ...previous,
        end: to,
        covers: [...new Set([...previous.covers, ...covers])],
      };
      continue;
    }
    segments.push({ span, start: from, end: to, covers });
  }
  return segments;
}
