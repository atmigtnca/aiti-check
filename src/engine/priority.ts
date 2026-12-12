import type { AnalysisResult } from './pipeline';
import { spanKey } from '../prompt/promptBuilder';
import type { Span } from './types';

export interface PriorityItem {
  expression: string;
  ruleId: string;
  ruleName: string;
  prescription: string;
}

export interface PrioritySentence {
  number: number;
  weight: number;
  rules: string[];
  hits: number;
  text: string;
  items: PriorityItem[];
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
    for (const span of sentence.spans()) {
      if (ignored.has(spanKey(span))) continue;
      const itemKey = `${sentence.index}:${span.ruleId}:${span.text}`;
      const item = seenItems.has(itemKey)
        ? null
        : { expression: span.text, ruleId: span.ruleId, ruleName: span.name, prescription: span.prescription };
      if (item) seenItems.add(itemKey);
      const current = bySentence.get(sentence.index);
      if (current) {
        current.weight += span.weight;
        current.hits += 1;
        if (!current.rules.includes(span.ruleId)) current.rules.push(span.ruleId);
        if (item) current.items.push(item);
      } else {
        bySentence.set(sentence.index, {
          number: sentence.index,
          weight: span.weight,
          rules: [span.ruleId],
          hits: 1,
          text: sentence.text,
          items: item ? [item] : [],
        });
      }
    }
  }
  return [...bySentence.values()]
    .filter((sentence) => sentence.weight > 0)
    .sort((a, b) => b.weight - a.weight || a.number - b.number)
    .slice(0, limit);
}
