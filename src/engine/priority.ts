import { spanGroups } from './overlaps';
import type { AnalysisResult } from './pipeline';
import { spanKey } from '../prompt/promptBuilder';
import type { Span } from './types';

export interface PriorityItem {
  expression: string;
  ruleId: string;
  ruleName: string;
  prescription: string;
  labels: readonly string[];
  prescriptions: readonly string[];
}

export interface PrioritySentence {
  number: number;
  weight: number;
  rules: string[];
  hits: number;
  text: string;
  items: PriorityItem[];
  ignoredCount: number;
}

export const PRIORITY_LIMIT = 3;

export function prioritySentences(
  result: AnalysisResult,
  ignored: ReadonlySet<string> = new Set(),
  limit: number = PRIORITY_LIMIT,
): PrioritySentence[] {
  const bySentence = new Map<number, PrioritySentence>();
  const seenItems = new Set<string>();
  for (const sentence of result.doc.sentences()) {
    const all = sentence.spans();
    const live = all.filter((span) => !ignored.has(spanKey(span)));
    const groups = spanGroups(live);
    if (groups.length === 0) continue;
    const rules: string[] = [];
    for (const span of live) if (!rules.includes(span.ruleId)) rules.push(span.ruleId);
    const items: PriorityItem[] = [];
    for (const group of groups) {
      const leader = group.leader;
      const itemKey = `${sentence.index}:${leader.ruleId}:${leader.text}`;
      if (seenItems.has(itemKey)) continue;
      seenItems.add(itemKey);
      const labels: string[] = [];
      const prescriptions: string[] = [];
      for (const span of group.members) {
        const label = `${span.ruleId} ${span.name}`;
        if (!labels.includes(label)) labels.push(label);
        const prescription = span.prescription.trim();
        if (prescription !== '' && !prescriptions.includes(prescription)) prescriptions.push(prescription);
      }
      items.push({
        expression: leader.text,
        ruleId: leader.ruleId,
        ruleName: leader.name,
        prescription: leader.prescription,
        labels,
        prescriptions,
      });
    }
    bySentence.set(sentence.index, {
      number: sentence.index,
      weight: groups.reduce((total, group) => total + group.leader.weight, 0),
      rules,
      hits: groups.length,
      text: sentence.text,
      items,
      ignoredCount: all.length - live.length,
    });
  }
  return [...bySentence.values()]
    .filter((sentence) => sentence.weight > 0)
    .sort((a, b) => b.weight - a.weight || a.number - b.number)
    .slice(0, limit);
}
