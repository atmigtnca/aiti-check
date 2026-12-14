import { analyze } from '../engine/pipeline';
import { lexiconEntries, LexiconRuleAdapter } from '../engine/rules/lexiconAdapter';
import type { Genre, Rule } from '../engine/types';
import { type Comparison, compareAnalyses } from './compare';

const restoreRules: Rule[] = lexiconEntries.filter((e) => e.restore).map((e) => new LexiconRuleAdapter(e).toRule());

export function newRestoreTells(before: string, after: string): Comparison['newRestoreTells'] {
  return restoreRules.flatMap((rule) => {
    if (rule.find(before).length) return [];
    return rule.find(after).map((m) => ({ ruleId: rule.id, name: rule.name, text: after.slice(m.start, m.end) }));
  });
}

export function compare(
  beforeText: string,
  afterText: string,
  genre: Genre = '일반',
  rules: readonly Rule[] = [],
): Comparison {
  const before = analyze(beforeText, genre, undefined, rules);
  const after = analyze(afterText, genre, undefined, rules);
  return compareAnalyses(before, after, newRestoreTells(before.text, after.text));
}
