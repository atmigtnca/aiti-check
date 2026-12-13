import type { Genre, MatchRange } from '../types';

interface OccurrenceRule {
  readonly min: number;
  readonly minInGenres?: Partial<Record<Genre, number>>;
  readonly always?: readonly string[];
}

const OCCURRENCE_RULES: Readonly<Record<string, OccurrenceRule>> = {
  'X-16': { min: 2 },
  'SM-02': { min: 2, minInGenres: { 보고서: 1, 논문: 1 } },
  'L-79': { min: 2, always: ['중요하게도'] },
  'L-87': { min: 2 },
  'L-06': { min: 2 },
  'L-20': { min: 2 },
  'L-24': { min: 2 },
  'L-31': { min: 2 },
  'L-44': { min: 2 },
  'L-45': { min: 2 },
  'L-53': { min: 2 },
  'L-59': { min: 2 },
  'L-65': { min: 2 },
  'WEB-067': { min: 1, minInGenres: { 메일: 2 } },
};

export function occurrencesEnough(
  ruleId: string,
  matches: readonly MatchRange[],
  text: string,
  genre?: Genre,
): readonly MatchRange[] {
  const rule = OCCURRENCE_RULES[ruleId];
  if (rule === undefined) return matches;
  if (rule.always?.some((phrase) => matches.some((match) => text.slice(match.start, match.end).trim() === phrase))) return matches;
  const minimum = (genre === undefined ? undefined : rule.minInGenres?.[genre]) ?? rule.min;
  return matches.length >= minimum ? matches : [];
}
