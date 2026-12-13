import { occurrencesEnough } from '../rules/occurrenceScope';
import { spanWeight } from '../score';
import type { Rule } from '../types';
import { type DetectContext, type Detector, type DetectorOutput, matchSpan } from './detector';

export class LexiconDetector implements Detector {
  readonly name = 'lexicon';
  constructor(private readonly rules: Rule[]) {}

  detect(ctx: DetectContext): DetectorOutput {
    const spans = this.rules.flatMap((rule) => {
      const matches = occurrencesEnough(rule.id, rule.find(ctx.doc.matchText), ctx.doc.matchText, ctx.genre);
      return matches.map((m) => matchSpan(rule, m.start, m.end, ctx, spanWeight({ source: 'lexicon', tier: rule.tier })));
    });
    return { spans, warnings: [] };
  }
}
