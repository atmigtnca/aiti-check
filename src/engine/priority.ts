import { distinctSpans } from './overlaps';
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
    const places = distinctSpans(live);
    if (places.length === 0) continue;
    const rules: string[] = [];
    for (const span of live) if (!rules.includes(span.ruleId)) rules.push(span.ruleId);
    const items: PriorityItem[] = [];
    for (const span of places) {
      const itemKey = `${sentence.index}:${span.ruleId}:${span.text}`;
      if (seenItems.has(itemKey)) continue;
      seenItems.add(itemKey);
      items.push({ expression: span.text, ruleId: span.ruleId, ruleName: span.name, prescription: span.prescription });
    }
    bySentence.set(sentence.index, {
      number: sentence.index,
      weight: places.reduce((total, span) => total + span.weight, 0),
      rules,
      hits: places.length,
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
