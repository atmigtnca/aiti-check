import { spanWeight } from '../score';
import type { TaxonomyPattern } from '../rules/taxonomy';
import { TaxonomyRuleAdapter } from '../rules/patternAdapter';
import type { MatchRange, Severity } from '../types';
import { type DetectContext, type Detector, type DetectorOutput, toSpan } from './detector';

export class PatternDetector implements Detector {
  readonly name = 'pattern';
  constructor(private readonly patterns: TaxonomyPattern[]) {}

  detect(ctx: DetectContext): DetectorOutput {
    const spans = this.patterns.flatMap((p) => {
      const rule = new TaxonomyRuleAdapter(p).toRule();
      const min = ctx.thresholds.patternMinCount[p.id] ?? p.minCount;
      const all = rule.find(ctx.doc.text);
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
