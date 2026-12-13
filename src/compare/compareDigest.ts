import { visibleResult } from '../engine/ignored';
import type { Comparison } from './compare';
import { remainingRules } from './remaining';

const percent = (rate: number): string => `${Math.round(rate * 100)}%`;

export function compareDigest(comparison: Comparison, ignored: ReadonlySet<string> = new Set()): string {
  const after = visibleResult(comparison.after, ignored);
  const scoreDelta = Math.round((after.score.per100 - comparison.before.score.per100) * 100) / 100;
  const lines: string[] = [
    `AI 티 전후 비교: ${comparison.before.score.per100}점 → ${after.score.per100}점 (${scoreDelta > 0 ? '+' : ''}${scoreDelta})`,
    `변경률 ${comparison.changeRateEstimated ? '약 ' : ''}${percent(comparison.changeRate)} (${comparison.changeLevel})`,
    comparison.improved ? '판정: 개선' : '판정: 개선으로 보지 않음',
    `등급 ${comparison.before.score.grade} → ${after.score.grade} · 걸린 곳 ${comparison.before.spans.length} → ${after.spans.length}개`,
  ];
  if (comparison.meaningChanges.length > 0) {
    lines.push(
      `의미 변경 의심: ${comparison.meaningChanges
        .map((change) => `${change.kind} "${change.original}"${change.sentence ? ` (문장 ${change.sentence.index})` : ''}`)
        .join(', ')}`,
    );
  }
  if (comparison.newRestoreTells.length > 0) {
    lines.push(`새로 생긴 AI 티: ${comparison.newRestoreTells.map((tell) => `${tell.text}(${tell.ruleId})`).join(', ')}`);
  }
  if (comparison.warningDeltas.length > 0) {
    lines.push(`문서 신호: ${comparison.warningDeltas.map((delta) => `${delta.name} ${delta.before}→${delta.after}`).join(', ')}`);
  }
  lines.push(`줄어든 항목: ${comparison.reduced.map((delta) => `${delta.ruleId} ${delta.before}→${delta.after}`).join(', ') || '없음'}`);
  lines.push(`새로 생긴 항목: ${comparison.added.map((delta) => `${delta.ruleId} ${delta.before}→${delta.after}`).join(', ') || '없음'}`);
  const remaining = remainingRules(after);
  const warningNames = after.warnings.map((warning) => warning.name).join(', ');
  lines.push(
    remaining.length > 0
      ? `고친 글에 남은 AI 티: ${after.spans.length}곳 · ${remaining.map((rule) => `${rule.ruleId} ${rule.count}회`).join(', ')}${after.warnings.length > 0 ? ` · 문서 경고 ${after.warnings.length}건` : ''}`
      : after.warnings.length > 0
        ? `고친 글에 남은 AI 티: 문장별 없음 · 문서 경고 ${after.warnings.length}건(${warningNames})`
        : '고친 글에 남은 AI 티: 없음',
  );
  return lines.join('\n');
}
