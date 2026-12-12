import { spanWeight } from '../score';
import type { TaxonomyPattern } from '../rules/taxonomy';
import { TaxonomyRuleAdapter } from '../rules/patternAdapter';
import type { MatchRange, Rule, Severity } from '../types';
import { type DetectContext, type Detector, type DetectorOutput, toSpan } from './detector';

export class PatternDetector implements Detector {
  readonly name = 'pattern';
  private readonly compiled: { pattern: TaxonomyPattern; rule: Rule }[];

  constructor(patterns: TaxonomyPattern[]) {
    this.compiled = patterns.map((pattern) => ({ pattern, rule: new TaxonomyRuleAdapter(pattern).toRule() }));
  }

  detect(ctx: DetectContext): DetectorOutput {
    const spans = this.compiled.flatMap(({ pattern: p, rule }) => {
      const min = ctx.thresholds.patternMinCount[p.id] ?? p.minCount;
      const all = rule.find(ctx.doc.text).filter((m) => withinPatternScope(p, ctx.doc.text, m.start));
      let hits: MatchRange[];
      if (p.scope === 'paragraph') {
        hits = ctx.doc.paragraphs.flatMap((para) => {
          const inPara = all.filter((m) => m.start >= para.start && m.start < para.end);
          return inPara.length >= min ? inPara : [];
        });
      } else {
        hits = all.length >= min ? all : [];
      }
      const severity: Severity = p.escalatingSeverity?.find((s) => hits.length >= s.atLeast)?.severity ?? p.severity;
      return hits.map((m) => toSpan(rule, m.start, m.end, ctx, spanWeight({ source: 'pattern', severity }), severity));
    });
    return { spans, warnings: [] };
  }
}

function withinPatternScope(pattern: TaxonomyPattern, text: string, start: number): boolean {
  if (pattern.positionFrom !== undefined && start < text.length * pattern.positionFrom) return false;
  if (!pattern.requiresSentenceStart) return true;
  let before = start - 1;
  while (before >= 0 && (text[before] === ' ' || text[before] === '\t')) before--;
  return before < 0 || /[.!?\n]/.test(text[before]);
}
