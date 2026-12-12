import { GENRES, type Genre, type MatchRange, type Rule } from '../types';
import { compileRegexWithUnicodeFallback } from './regex';

export const CUSTOM_RULE_PREFIX = 'U-';
export const CUSTOM_RULE_SEVERITY = 'S2';

export interface CustomRuleSource {
  id: string;
  name: string;
  pattern: string;
  prescription: string;
  genre: string;
}

function findAll(regex: RegExp, text: string): MatchRange[] {
  const ranges: MatchRange[] = [];
  for (const match of text.matchAll(regex)) {
    if (match.index !== undefined && match[0].length > 0) {
      ranges.push({ start: match.index, end: match.index + match[0].length });
    }
  }
  return ranges;
}

export function toCustomRule(source: CustomRuleSource): Rule {
  const regex = compileRegexWithUnicodeFallback(source.pattern, 'g');
  return {
    id: `${CUSTOM_RULE_PREFIX}${source.id}`,
    source: 'custom',
    name: source.name,
    severity: CUSTOM_RULE_SEVERITY,
    prescription:
      source.genre === '전체'
        ? { 일반: source.prescription }
        : { [source.genre as Genre]: source.prescription },
    skipGenres: source.genre === '전체' ? [] : GENRES.filter((genre) => genre !== source.genre),
    restore: false,
    find: (text) => findAll(regex, text),
  };
}

export function customRules(sources: readonly CustomRuleSource[]): Rule[] {
  return sources.map(toCustomRule);
}
