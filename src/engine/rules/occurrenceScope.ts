import type { MatchRange } from '../types';

const MIN_OCCURRENCES: Readonly<Record<string, number>> = { 'X-16': 2 };

export function occurrencesEnough(ruleId: string, matches: readonly MatchRange[]): readonly MatchRange[] {
  const minimum = MIN_OCCURRENCES[ruleId];
  if (minimum === undefined || matches.length >= minimum) return matches;
  return [];
}
