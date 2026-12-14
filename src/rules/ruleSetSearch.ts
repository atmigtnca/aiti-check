import type { RuleSetRecord } from './ruleSetModel';

const SEARCHABLE_FIELDS = ['name', 'pattern', 'prescription', 'genre'] as const;

function searchText(value: string): string {
  return value.normalize('NFKC').toLowerCase();
}

export function filterRuleSets(rules: readonly RuleSetRecord[], query: string): readonly RuleSetRecord[] {
  const needle = searchText(query).trim();
  if (needle === '') return rules;
  const found = rules.filter((rule) => SEARCHABLE_FIELDS.some((field) => searchText(rule[field]).includes(needle)));
  return found.length === rules.length ? rules : found;
}
