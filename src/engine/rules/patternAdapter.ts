import type { MatchRange, Rule } from '../types';
import { literalFilter, mayMatch } from './literalPrefilter';
import { compileRegexWithUnicodeFallback } from './regex';
import type { PatternSpec } from './patternSpec';

export class TaxonomyRuleAdapter {
  constructor(private readonly pattern: PatternSpec) {}

  toRule(): Rule {
    const p = this.pattern;
    const rx = compileRegexWithUnicodeFallback(p.regex, 'g');
    const filter = literalFilter(p.regex);
    return {
      id: p.id,
      source: 'pattern',
      name: p.name,
      severity: p.severity,
      prescription: { 일반: p.prescription },
      skipGenres: p.skipGenres ?? [],
      restore: false,
      find(text: string): MatchRange[] {
        if (!mayMatch(filter, text)) return [];
        return [...text.matchAll(rx)].map((m) => ({ start: m.index, end: m.index + m[0].length }));
      },
    };
  }
}
