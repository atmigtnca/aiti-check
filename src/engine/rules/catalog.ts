import { type Genre } from '../types';
import { ALL_PATTERNS } from './allPatterns';
import { lexiconEntries } from './lexiconAdapter';

export type RuleKind = '패턴' | '어휘';
export type RuleKindFilter = RuleKind | '전체';

export interface CatalogRule {
  id: string;
  name: string;
  kind: RuleKind;
  level: string;
  prescription: string;
  skipGenres: Genre[];
}

const TIER_LABELS: Record<string, string> = {
  change: '교체 어휘',
  conditional: '조건부 어휘',
};

const PATTERN_RULES: CatalogRule[] = ALL_PATTERNS.map((pattern) => ({
  id: pattern.id,
  name: pattern.name,
  kind: '패턴',
  level: pattern.severity,
  prescription: pattern.prescription,
  skipGenres: pattern.skipGenres ?? [],
}));

export function ruleCatalog(genre: Genre): CatalogRule[] {
  return [
    ...PATTERN_RULES,
    ...lexiconEntries.map((entry) => ({
      id: entry.id,
      name: entry.headword,
      kind: '어휘' as const,
      level: TIER_LABELS[entry.tier] ?? entry.tier,
      prescription: entry.how[genre] ?? entry.how['일반'] ?? '',
      skipGenres: entry.skip_genres as Genre[],
    })),
  ];
}

export const RULE_WINDOW_SIZE = 30;

export interface RuleWindow {
  visible: CatalogRule[];
  remaining: number;
}

export function ruleWindow(rules: readonly CatalogRule[], limit: number): RuleWindow {
  const bounded = Number.isFinite(limit) ? Math.max(0, Math.min(rules.length, Math.trunc(limit))) : 0;
  return { visible: rules.slice(0, bounded), remaining: rules.length - bounded };
}

export function searchRules(rules: readonly CatalogRule[], query: string, kind: RuleKindFilter): CatalogRule[] {
  const needle = query.trim().toLowerCase();
  return rules.filter(
    (rule) =>
      (kind === '전체' || rule.kind === kind) &&
      (needle === '' || `${rule.id} ${rule.name} ${rule.prescription}`.toLowerCase().includes(needle)),
  );
}
