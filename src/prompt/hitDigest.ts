import { visibleResult } from '../engine/ignored';
import type { AnalysisResult } from '../engine/pipeline';
import { WARNING_ACTIONS } from './exportTemplate';
import { fixGroups, fixItemsFrom, spanKey } from './promptBuilder';

export function hasDigestItems(result: AnalysisResult, ignored: ReadonlySet<string> = new Set()): boolean {
  return result.warnings.length > 0 || fixItemsFrom(result, ignored).length > 0;
}

export interface HitDigestOptions {
  reanalyzed?: boolean;
}

export function hitDigest(result: AnalysisResult, ignored: ReadonlySet<string> = new Set(), options: HitDigestOptions = {}): string {
  const items = fixItemsFrom(result, ignored);
  const counted = visibleResult(result, ignored);
  const hidden = result.spans.filter((span) => ignored.has(spanKey(span))).length;
  const header = [
    `AI 티 검사: ${counted.score.per100}점/100자`,
    `등급 ${counted.score.grade}`,
    `걸린 곳 ${counted.spans.length}개`,
    hidden > 0 ? `무시로 뺀 지적 ${hidden}개(전체 ${result.spans.length}개)` : '',
    options.reanalyzed ? '지금 규칙으로 다시 검사함' : '',
  ]
    .filter((part) => part !== '')
    .join(' · ');
  const warnings = result.warnings.length
    ? `\n\n문서 경고\n${result.warnings
        .map((warning) => `- ${warning.name}: ${warning.message}${warningAction(warning.id)}`)
        .join('\n')}`
    : '';
  if (items.length === 0) {
    const empty = hidden > 0 ? `걸린 항목이 없습니다. 무시로 뺀 지적 ${hidden}개는 목록에서 되살릴 수 있습니다.` : '걸린 항목이 없습니다.';
    return `${header}\n\n${empty}${warnings}`;
  }
  const body = fixGroups(items)
    .map((group) => {
      const lines = group.items.map((item) => {
        const prescriptions = item.prescriptions.map((prescription) => `\n    처방: ${prescription}`).join('');
        return `  - ${item.ruleName} "${item.expression}"${prescriptions}`;
      });
      return `문장 ${group.sentence} — "${group.sentenceText}"\n${lines.join('\n')}`;
    })
    .join('\n\n');
  return `${header}\n\n${body}${warnings}`;
}

function warningAction(id: string): string {
  const action = WARNING_ACTIONS[id];
  return action === undefined ? '' : `\n  처방: ${action}`;
}
