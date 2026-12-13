import type { DocumentNode } from '../document';
import type { PrescriptionSelector, Thresholds } from '../genre';
import type { DocumentWarning, Genre, Rule, Span } from '../types';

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

export function toSpan(rule: Rule, start: number, end: number, ctx: DetectContext, weight: number, severity = rule.severity): Span {
  return {
    ruleId: rule.id,
    source: rule.source,
    name: rule.name,
    start,
    end,
    text: ctx.doc.text.slice(start, end).replace(/[ \t]*\n[ \t]*/g, ' '),
    severity,
    tier: rule.tier,
    weight,
    prescription: ctx.selector.pick(rule.prescription),
    changeWhen: rule.changeWhen ? ctx.selector.pick(rule.changeWhen) : undefined,
    keepWhen: rule.keepWhen ? ctx.selector.pick(rule.keepWhen) : undefined,
  };
}
