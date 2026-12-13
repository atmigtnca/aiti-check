import { occurrencesEnough } from '../rules/occurrenceScope';
import { spanWeight } from '../score';
import type { Genre, Rule, Span } from '../types';
import { type DetectContext, type Detector, type DetectorOutput, matchSpan, usableMatches } from './detector';

const DEFINITION_RULE = 'L-53';
const DEFINITION_GENRE: Genre = '논문';
const DEFINITION_SUBJECT = /(?:는 것은|란)\s/;

function isTermDefinition(text: string, start: number): boolean {
  const sentenceStart =
    Math.max(
      text.lastIndexOf('.', start - 1),
      text.lastIndexOf('!', start - 1),
      text.lastIndexOf('?', start - 1),
      text.lastIndexOf('\n', start - 1),
    ) + 1;
  return DEFINITION_SUBJECT.test(text.slice(sentenceStart, start));
}

export class LexiconDetector implements Detector {
  readonly name = 'lexicon';
  constructor(private readonly rules: Rule[]) {}

  detect(ctx: DetectContext): DetectorOutput {
    const spans: Span[] = [];
    for (const rule of Array.isArray(this.rules) ? this.rules : []) {
      try {
        const found = usableMatches(rule, ctx.doc.matchText);
        if (found.length === 0) continue;
        const enough = occurrencesEnough(rule.id, found, ctx.doc.matchText, ctx.genre);
        const matches =
          rule.id === DEFINITION_RULE && ctx.genre === DEFINITION_GENRE
            ? enough.filter((match) => !isTermDefinition(ctx.doc.matchText, match.start))
            : enough;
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
