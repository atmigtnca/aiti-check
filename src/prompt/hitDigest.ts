import type { AnalysisResult } from '../engine/pipeline';
import { fixGroups, fixItemsFrom, spanKey } from './promptBuilder';

export function hitDigest(result: AnalysisResult, ignored: ReadonlySet<string> = new Set()): string {
  const items = fixItemsFrom(result, ignored);
  const hitCount = result.spans.filter((span) => !ignored.has(spanKey(span))).length;
  const header = `AI 티 검사: ${result.score.per100}점/100자 · 등급 ${result.score.grade} · 걸린 곳 ${hitCount}개`;
  const warnings = result.warnings.length
    ? `\n\n문서 경고\n${result.warnings.map((warning) => `- ${warning.name}: ${warning.message}`).join('\n')}`
    : '';
  if (items.length === 0) return `${header}\n\n걸린 항목이 없습니다.${warnings}`;
  const body = fixGroups(items)
    .map((group) => {
      const lines = group.items.map((item) => `  - ${item.ruleName} "${item.expression}"\n    처방: ${item.prescription}`);
      return `문장 ${group.sentence} — "${group.sentenceText}"\n${lines.join('\n')}`;
    })
    .join('\n\n');
  return `${header}\n\n${body}${warnings}`;
}
