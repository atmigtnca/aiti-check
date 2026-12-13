import type { Genre, MatchRange, Rule, Severity } from '../types';
import { literalFilter, mayMatch, type LiteralFilter } from './literalPrefilter';
import { compileRegexWithUnicodeFallback } from './regex';
import type { PatternSpec } from './patternSpec';

const SEVERITIES: readonly Severity[] = ['S1', 'S2', 'S3'];

function readField(run: () => unknown): unknown {
  try {
    return run();
  } catch {
    return undefined;
  }
}

export class TaxonomyRuleAdapter {
  constructor(private readonly pattern: PatternSpec) {}

  toRule(): Rule {
    const spec =
      this.pattern !== null && typeof this.pattern === 'object' ? (this.pattern as PatternSpec) : null;
    const id = readField(() => spec?.id);
    const name = readField(() => spec?.name);
    const prescription = readField(() => spec?.prescription);
    const severity = readField(() => spec?.severity);
    const skipGenres = readField(() => spec?.skipGenres);
    const source = readField(() => spec?.regex);
    let regex: RegExp | null = null;
    let filter: LiteralFilter | null = null;
    if (typeof source === 'string') {
      try {
        regex = compileRegexWithUnicodeFallback(source, 'g');
        filter = literalFilter(source);
      } catch {
        regex = null;
        filter = null;
      }
    }
    return {
      id: typeof id === 'string' ? id : '',
      source: 'pattern',
      name: typeof name === 'string' ? name : '',
      severity: SEVERITIES.includes(severity as Severity) ? (severity as Severity) : undefined,
      prescription: { 일반: typeof prescription === 'string' ? prescription : '' },
      skipGenres: Array.isArray(skipGenres) ? (skipGenres as Genre[]) : [],
      restore: false,
      find(text: string): MatchRange[] {
        if (regex === null || typeof text !== 'string') return [];
        if (!mayMatch(filter, text)) return [];
        return [...text.matchAll(regex)]
          .filter((match) => match[0].length > 0)
          .map((match) => ({ start: match.index, end: match.index + match[0].length }));
      },
    };
  }
}
