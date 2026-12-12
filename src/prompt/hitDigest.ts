import type { AnalysisResult } from '../engine/pipeline';
import { fixItemsFrom, spanKey } from './promptBuilder';

export function hitDigest(result: AnalysisResult, ignored: ReadonlySet<string> = new Set()): string {
  const items = fixItemsFrom(result, ignored);
  const hitCount = result.spans.filter((span) => !ignored.has(spanKey(span))).length;
  const header = `AI 티 검사: ${result.score.per100}점/100자 · 등급 ${result.score.grade} · 걸린 곳 ${hitCount}개`;
  if (items.length === 0) return `${header}\n\n걸린 항목이 없습니다.`;
  const body = items
    .map((item) => `문장 ${item.sentence} · ${item.ruleName} "${item.expression}"\n  처방: ${item.prescription}`)
    .join('\n');
  return `${header}\n\n${body}`;
}
