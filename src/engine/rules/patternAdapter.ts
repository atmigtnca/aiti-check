import type { MatchRange, Rule } from '../types';
import { compileRegexWithUnicodeFallback } from './regex';
import type { TaxonomyPattern } from './taxonomy';

export class TaxonomyRuleAdapter {
  constructor(private readonly pattern: TaxonomyPattern) {}

  toRule(): Rule {
    const p = this.pattern;
    const rx = compileRegexWithUnicodeFallback(p.regex, 'g');
    return {
      id: p.id,
      source: 'pattern',
      name: p.name,
      severity: p.severity,
      prescription: { 일반: p.prescription },
      skipGenres: [],
      restore: false,
      find(text: string): MatchRange[] {
        return [...text.matchAll(rx)].map((m) => ({ start: m.index, end: m.index + m[0].length }));
      },
    };
  }
}
