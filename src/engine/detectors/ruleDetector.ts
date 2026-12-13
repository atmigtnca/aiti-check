import { spanWeight } from '../score';
import type { Rule, Span } from '../types';
import { type DetectContext, type Detector, type DetectorOutput, matchSpan, usableMatches } from './detector';

export class RuleDetector implements Detector {
  readonly name = 'custom';
  constructor(private readonly rules: Rule[]) {}

  detect(ctx: DetectContext): DetectorOutput {
    const spans: Span[] = [];
    for (const rule of Array.isArray(this.rules) ? this.rules : []) {
      for (const match of usableMatches(rule, ctx.doc.matchText)) {
        try {
          spans.push(matchSpan(rule, match.start, match.end, ctx, spanWeight(rule)));
        } catch {
        }
      }
    }
    return { spans, warnings: [] };
  }
}
