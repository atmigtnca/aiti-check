import type { MatchRange, Rule } from '../types';
import { compileRegex } from './regex';
import type { TaxonomyPattern } from './taxonomy';

/** Adapter: taxonomy 패턴 정의를 내부 Rule로 바꾼다. 횟수 조건은 PatternDetector가 본다. */
export class TaxonomyRuleAdapter {
  constructor(private readonly pattern: TaxonomyPattern) {}

  toRule(): Rule {
    const p = this.pattern;
    const rx = compileRegex(p.regex, 'g');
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
