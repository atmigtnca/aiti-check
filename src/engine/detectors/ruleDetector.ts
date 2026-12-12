import { spanWeight } from '../score';
import type { Rule } from '../types';
import { type DetectContext, type Detector, type DetectorOutput, toSpan } from './detector';

export class RuleDetector implements Detector {
  readonly name = 'custom';
  constructor(private readonly rules: Rule[]) {}

  detect(ctx: DetectContext): DetectorOutput {
    const spans = this.rules.flatMap((rule) =>
      rule.find(ctx.doc.text).map((match) => toSpan(rule, match.start, match.end, ctx, spanWeight(rule))),
    );
    return { spans, warnings: [] };
  }
}
