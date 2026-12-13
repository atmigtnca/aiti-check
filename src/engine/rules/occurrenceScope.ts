import type { Genre, MatchRange } from '../types';

interface OccurrenceRule {
  readonly min: number;
  readonly minInGenres?: Partial<Record<Genre, number>>;
}

const OCCURRENCE_RULES: Readonly<Record<string, OccurrenceRule>> = {
  'X-16': { min: 2 },
  'SM-02': { min: 2, minInGenres: { 보고서: 1, 논문: 1 } },
};

export function occurrencesEnough(ruleId: string, matches: readonly MatchRange[], genre?: Genre): readonly MatchRange[] {
  const rule = OCCURRENCE_RULES[ruleId];
  if (rule === undefined) return matches;
  const minimum = (genre === undefined ? undefined : rule.minInGenres?.[genre]) ?? rule.min;
  return matches.length >= minimum ? matches : [];
}
