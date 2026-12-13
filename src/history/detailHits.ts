import type { Span } from '../engine/types';
import type { TopHit } from './checkModel';

export interface SentenceSpans {
  index: number;
  spans(): Span[];
}

export interface LocatedSpan {
  sentence: number;
  span: Span;
}

export interface StoredHits {
  hitCount: number;
  topHits: readonly TopHit[];
}

export type DetailHits =
  | { source: 'current'; hits: readonly LocatedSpan[]; storedCount: number; currentCount: number }
  | { source: 'stored'; hits: readonly TopHit[]; storedCount: number; currentCount: number };

export function detailHits(record: StoredHits, sentences: readonly SentenceSpans[]): DetailHits {
  const hits = sentences.flatMap((sentence) => sentence.spans().map((span) => ({ sentence: sentence.index, span })));
  if (hits.length === 0 && record.topHits.length > 0) {
    return { source: 'stored', hits: record.topHits, storedCount: record.hitCount, currentCount: 0 };
  }
  return { source: 'current', hits, storedCount: record.hitCount, currentCount: hits.length };
}

export function hitCountNotice(hits: DetailHits): string {
  if (hits.source === 'stored') {
    const head = `저장할 때 ${hits.storedCount}곳이 걸렸고 지금 규칙으로는 걸리는 곳이 없습니다. 저장 당시 목록을 보여 줍니다.`;
    return hits.hits.length < hits.storedCount ? `${head} 저장 당시 상위 ${hits.hits.length}곳만 남겼습니다.` : head;
  }
  if (hits.storedCount === hits.currentCount) return `지금 규칙으로 ${hits.currentCount}곳이 걸렸습니다.`;
  return `저장할 때는 ${hits.storedCount}곳, 지금 규칙으로는 ${hits.currentCount}곳입니다. 규칙이 바뀌었을 수 있습니다.`;
}

export interface RuleGroup {
  ruleId: string;
  name: string;
  count: number;
  first: LocatedSpan;
}

export function ruleGroups(hits: readonly LocatedSpan[]): RuleGroup[] {
  const groups = new Map<string, RuleGroup>();
  for (const hit of hits) {
    const current = groups.get(hit.span.ruleId);
    if (current) current.count += 1;
    else groups.set(hit.span.ruleId, { ruleId: hit.span.ruleId, name: hit.span.name, count: 1, first: hit });
  }
  return [...groups.values()].sort(
    (left, right) =>
      right.count - left.count ||
      left.first.sentence - right.first.sentence ||
      left.first.span.start - right.first.span.start ||
      left.ruleId.localeCompare(right.ruleId),
  );
}
