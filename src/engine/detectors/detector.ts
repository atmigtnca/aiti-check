import type { DocumentNode } from '../document';
import type { PrescriptionSelector, Thresholds } from '../genre';
import type { DocumentWarning, Genre, MatchRange, Rule, Span } from '../types';

export interface DetectContext {
  doc: DocumentNode;
  genre: Genre;
  selector: PrescriptionSelector;
  thresholds: Thresholds;
}

export interface DetectorOutput {
  spans: Span[];
  warnings: DocumentWarning[];
}

export interface Detector {
  readonly name: string;
  detect(ctx: DetectContext): DetectorOutput;
}

export function toSpan(rule: Rule, start: number, end: number, ctx: DetectContext, weight: number, severity = rule.severity, display?: string): Span {
  return {
    ruleId: rule.id,
    source: rule.source,
    name: rule.name,
    start,
    end,
    text: (display ?? ctx.doc.text.slice(start, end)).replace(/[ \t]*\n[ \t]*/g, ' '),
    severity,
    tier: rule.tier,
    weight,
    prescription: ctx.selector.pick(rule.prescription),
    changeWhen: rule.changeWhen ? ctx.selector.pick(rule.changeWhen) : undefined,
    keepWhen: rule.keepWhen ? ctx.selector.pick(rule.keepWhen) : undefined,
  };
}

export function usableMatches(rule: Rule, text: string): MatchRange[] {
  let found: unknown;
  try {
    found = rule.find(text);
  } catch {
    return [];
  }
  if (!Array.isArray(found)) return [];
  const matches: MatchRange[] = [];
  for (const match of found) {
    try {
      if (match === null || typeof match !== 'object') continue;
      const { start, end } = match as MatchRange;
      if (typeof start !== 'number' || typeof end !== 'number') continue;
      if (!Number.isFinite(start) || !Number.isFinite(end)) continue;
      const from = Math.trunc(start);
      const to = Math.trunc(end);
      if (from < 0 || to <= from || to > text.length) continue;
      matches.push({ start: from, end: to });
    } catch {
      continue;
    }
  }
  return matches;
}

export function matchSpan(rule: Rule, start: number, end: number, ctx: DetectContext, weight: number, severity = rule.severity): Span {
  const range = ctx.doc.originalRange(start, end);
  return toSpan(rule, range.start, range.end, ctx, weight, severity, ctx.doc.matchText.slice(start, end));
}
