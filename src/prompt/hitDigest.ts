import { visibleResult } from '../engine/ignored';
import type { AnalysisResult } from '../engine/pipeline';
import { WARNING_ACTIONS } from './exportTemplate';
import { fixGroups, fixItemsFrom, spanKey, type FixItem } from './promptBuilder';
import { ruleBriefs } from './ruleBrief';

export const HIT_DIGEST_CHAR_MAX = 30_000;

function codePointLength(text: string): number {
  let pairs = 0;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    if (code < 0xd800 || code > 0xdbff) continue;
    const next = text.charCodeAt(index + 1);
    if (next >= 0xdc00 && next <= 0xdfff) {
      pairs += 1;
      index += 1;
    }
  }
  return text.length - pairs;
}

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
  const full = `${header}\n\n${body}${warnings}`;
  if (codePointLength(full) <= HIT_DIGEST_CHAR_MAX) return full;
  return summarizedDigest(header, warnings, items);
}

function summarizedDigest(header: string, warnings: string, items: readonly FixItem[]): string {
  const briefs = ruleBriefs(items);
  const intro = `작업 목록이 길어 ${items.length}개 항목을 규칙 ${briefs.length}가지로 묶었습니다.`;
  const lines = [intro];
  let used = codePointLength(header) + codePointLength(intro) + codePointLength(warnings) + 2;
  for (const brief of briefs) {
    const score = `${brief.count}곳 ${brief.points}점`;
    const line = brief.prescriptions.length ? `- ${brief.ruleName} ${score}: ${brief.prescriptions.join(' / ')}` : `- ${brief.ruleName} ${score}`;
    const remaining = briefs.length - lines.length + 1;
    const tail = remaining > 1 ? `\n- 외 ${remaining - 1}개 규칙` : '';
    if (used + codePointLength(line) + codePointLength(tail) + 1 > HIT_DIGEST_CHAR_MAX) break;
    lines.push(line);
    used += codePointLength(line) + 1;
  }
  const omitted = briefs.length - lines.length + 1;
  if (omitted > 0) lines.push(`- 외 ${omitted}개 규칙`);
  return `${header}\n\n${lines.join('\n')}${warnings}`;
}

function warningAction(id: string): string {
  const action = WARNING_ACTIONS[id];
  return action === undefined ? '' : `\n  처방: ${action}`;
}
