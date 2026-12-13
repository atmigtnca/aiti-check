import { occurrencesEnough } from '../rules/occurrenceScope';
import { spanWeight } from '../score';
import type { Rule, Span } from '../types';
import { type DetectContext, type Detector, type DetectorOutput, matchSpan, usableMatches } from './detector';

export class LexiconDetector implements Detector {
  readonly name = 'lexicon';
  constructor(private readonly rules: Rule[]) {}

  detect(ctx: DetectContext): DetectorOutput {
    const spans: Span[] = [];
    for (const rule of Array.isArray(this.rules) ? this.rules : []) {
      try {
        const found = usableMatches(rule, ctx.doc.matchText);
        if (found.length === 0) continue;
        const matches = occurrencesEnough(rule.id, found, ctx.doc.matchText, ctx.genre);
        for (const match of matches) {
          try {
            spans.push(matchSpan(rule, match.start, match.end, ctx, spanWeight({ source: 'lexicon', tier: rule.tier })));
          } catch {
          }
        }
      } catch {
        continue;
      }
    }
    return { spans, warnings: [] };
  }
}
