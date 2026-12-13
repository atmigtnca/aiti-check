import type { AnalysisResult } from '../engine/pipeline';
import type { Span } from '../engine/types';
import { spanKey } from '../prompt/promptBuilder';

export type HitLevel = 'priority' | 'conditional';
export type LevelChoice = 'all' | HitLevel;

export interface HitEntry {
  readonly sentence: number;
  readonly sentenceText: string;
  readonly span: Span;
  readonly key: string;
  readonly ignored: boolean;
}

export interface HitFilter {
  readonly ruleId: string | null;
  readonly level: LevelChoice;
  readonly hideIgnored: boolean;
}

export interface RuleTotal {
  readonly ruleId: string;
  readonly name: string;
  readonly remaining: number;
  readonly total: number;
}

export const EVERY_HIT: HitFilter = { ruleId: null, level: 'all', hideIgnored: false };

export function collectHits(result: AnalysisResult, ignored: ReadonlySet<string>): HitEntry[] {
  return result.doc.sentences().flatMap((sentence) =>
    sentence.spans().map((span) => {
      const key = spanKey(span);
      return { sentence: sentence.index, sentenceText: sentence.text, span, key, ignored: ignored.has(key) };
    }),
  );
}

export function hitLevel(span: Span): HitLevel {
  if (span.tier) return span.tier === 'conditional' ? 'conditional' : 'priority';
  return span.severity === 'S3' ? 'conditional' : 'priority';
}

export function ruleTotals(entries: readonly HitEntry[]): RuleTotal[] {
  const totals = new Map<string, { name: string; remaining: number; total: number }>();
  for (const entry of entries) {
    const next = totals.get(entry.span.ruleId) ?? { name: entry.span.name, remaining: 0, total: 0 };
    next.total += 1;
    if (!entry.ignored) next.remaining += 1;
    totals.set(entry.span.ruleId, next);
  }
  return [...totals]
    .map(([ruleId, total]) => ({ ruleId, ...total }))
    .sort((a, b) => b.remaining - a.remaining || b.total - a.total || a.ruleId.localeCompare(b.ruleId));
}

export function levelTotals(entries: readonly HitEntry[]): Record<HitLevel, number> {
  const totals: Record<HitLevel, number> = { priority: 0, conditional: 0 };
  for (const entry of entries) if (!entry.ignored) totals[hitLevel(entry.span)] += 1;
  return totals;
}

export function normalizeFilter(filter: HitFilter, entries: readonly HitEntry[]): HitFilter {
  if (filter.ruleId === null) return filter;
  const present = entries.some((entry) => entry.span.ruleId === filter.ruleId);
  return present ? filter : { ...filter, ruleId: null };
}

export function selectHits(entries: readonly HitEntry[], filter: HitFilter): HitEntry[] {
  return entries.filter(
    (entry) =>
      (filter.ruleId === null || entry.span.ruleId === filter.ruleId) &&
      (filter.level === 'all' || hitLevel(entry.span) === filter.level) &&
      (!filter.hideIgnored || !entry.ignored),
  );
}

export function isNarrowed(filter: HitFilter): boolean {
  return filter.ruleId !== null || filter.level !== 'all' || filter.hideIgnored;
}
