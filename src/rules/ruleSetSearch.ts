import type { RuleSetRecord } from './ruleSetModel';

const SEARCHABLE_FIELDS = ['name', 'pattern', 'prescription', 'genre'] as const;

export function filterRuleSets(rules: readonly RuleSetRecord[], query: string): readonly RuleSetRecord[] {
  const needle = query.trim().toLowerCase();
  if (needle === '') return rules;
  const found = rules.filter((rule) => SEARCHABLE_FIELDS.some((field) => rule[field].toLowerCase().includes(needle)));
  return found.length === rules.length ? rules : found;
}
