import type { AnalysisResult } from './pipeline';
import { spanKey } from '../prompt/promptBuilder';
import type { Span } from './types';

export interface PrioritySentence {
  number: number;
  weight: number;
  rules: string[];
  hits: number;
  text: string;
}

export const PRIORITY_LIMIT = 3;

export function prioritySentences(
  result: AnalysisResult,
  ignored: ReadonlySet<string> = new Set(),
  limit: number = PRIORITY_LIMIT,
): PrioritySentence[] {
  const bySentence = new Map<number, PrioritySentence>();
  for (const sentence of result.doc.sentences()) {
    for (const span of sentence.spans()) {
      if (ignored.has(spanKey(span))) continue;
      const current = bySentence.get(sentence.index);
      if (current) {
        current.weight += span.weight;
        current.hits += 1;
        if (!current.rules.includes(span.ruleId)) current.rules.push(span.ruleId);
      } else {
        bySentence.set(sentence.index, { number: sentence.index, weight: span.weight, rules: [span.ruleId], hits: 1, text: sentence.text });
      }
    }
  }
  return [...bySentence.values()]
    .filter((sentence) => sentence.weight > 0)
    .sort((a, b) => b.weight - a.weight || a.number - b.number)
    .slice(0, limit);
}
