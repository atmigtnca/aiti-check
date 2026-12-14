import { visibleResult } from '../engine/ignored';
import type { AnalysisResult } from '../engine/pipeline';
import type { Grade, Score } from '../engine/score';
import type { DocumentWarning, Span } from '../engine/types';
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

function oneLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function quotedField(text: string): string {
  return oneLine(text).replaceAll('"', "'");
}

function ignoredOf(ignored: ReadonlySet<string>): ReadonlySet<string> {
  return ignored !== null && typeof ignored === 'object' && typeof ignored.has === 'function' ? ignored : new Set();
}

function isUsableSpan(value: unknown): value is Span {
  if (value === null || typeof value !== 'object') return false;
  const span = value as Span;
  return (
    typeof span.ruleId === 'string' &&
    typeof span.text === 'string' &&
    Number.isFinite(span.start) &&
    Number.isFinite(span.end)
  );
}

function isUsableWarning(value: unknown): value is DocumentWarning {
  if (value === null || typeof value !== 'object') return false;
  const warning = value as DocumentWarning;
  return typeof warning.id === 'string' && typeof warning.name === 'string' && typeof warning.message === 'string';
}

function scoreOf(value: unknown): Score {
  const score = (value !== null && typeof value === 'object' ? value : {}) as Score;
  const grade: Grade = score.grade === '보통' || score.grade === '높음' ? score.grade : '낮음';
  return {
    total: Number.isFinite(score.total) ? score.total : 0,
    per100: Number.isFinite(score.per100) ? score.per100 : 0,
    grade,
  };
}

function normalizedResult(result: AnalysisResult): AnalysisResult | null {
  if (result === null || typeof result !== 'object') return null;
  if (typeof result.doc?.sentences !== 'function') return null;
  return {
    ...result,
    spans: Array.isArray(result.spans) ? result.spans.filter(isUsableSpan) : [],
    warnings: Array.isArray(result.warnings) ? result.warnings.filter(isUsableWarning) : [],
    score: scoreOf(result.score),
    bodyChars: Number.isFinite(result.bodyChars) && result.bodyChars > 0 ? Math.trunc(result.bodyChars) : 0,
  };
}

export function hasDigestItems(result: AnalysisResult, ignored: ReadonlySet<string> = new Set()): boolean {
  const normalized = normalizedResult(result);
  if (normalized === null) return false;
  return normalized.warnings.length > 0 || fixItemsFrom(normalized, ignoredOf(ignored)).length > 0;
}

export interface HitDigestOptions {
  reanalyzed?: boolean;
}

export function hitDigest(result: AnalysisResult, ignored: ReadonlySet<string> = new Set(), options: HitDigestOptions = {}): string {
  const normalized = normalizedResult(result);
  if (normalized === null) return '걸린 항목이 없습니다.';
  const ignoredSet = ignoredOf(ignored);
  const items = fixItemsFrom(normalized, ignoredSet);
  const counted = visibleResult(normalized, ignoredSet);
  const countedScore = scoreOf(counted.score);
  const hidden = normalized.spans.filter((span) => ignoredSet.has(spanKey(span))).length;
  const header = [
    `AI 티 검사: ${countedScore.per100}점/100자`,
    `등급 ${countedScore.grade}`,
    `걸린 곳 ${counted.spans.length}개`,
    hidden > 0 ? `무시로 뺀 지적 ${hidden}개(전체 ${normalized.spans.length}개)` : '',
    options !== null && typeof options === 'object' && options.reanalyzed === true ? '지금 규칙으로 다시 검사함' : '',
  ]
    .filter((part) => part !== '')
    .join(' · ');
  const warnings = normalized.warnings.length
    ? `\n\n문서 경고\n${normalized.warnings
        .map((warning) => `- ${oneLine(warning.name)}: ${oneLine(warning.message)}${warningAction(warning.id)}`)
        .join('\n')}`
    : '';
  if (items.length === 0) {
    const empty = hidden > 0 ? `걸린 항목이 없습니다. 무시로 뺀 지적 ${hidden}개는 목록에서 되살릴 수 있습니다.` : '걸린 항목이 없습니다.';
    return `${header}\n\n${empty}${warnings}`;
  }
  const body = fixGroups(items)
    .map((group) => {
      const lines = group.items.map((item) => {
        const prescriptions = item.prescriptions.map((prescription) => `\n    처방: ${oneLine(prescription)}`).join('');
        return `  - ${oneLine(item.ruleName)} "${quotedField(item.expression)}"${prescriptions}`;
      });
      return `문장 ${group.sentence} — "${quotedField(group.sentenceText)}"\n${lines.join('\n')}`;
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
    const line = brief.prescriptions.length
      ? `- ${oneLine(brief.ruleName)} ${score}: ${brief.prescriptions.map(oneLine).join(' / ')}`
      : `- ${oneLine(brief.ruleName)} ${score}`;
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
