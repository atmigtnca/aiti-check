import type { Comparison, MeaningChange, WarningDelta } from './compare';
import { remainingRules } from './remaining';
import { describeSentenceDiff, sentenceDiff } from './sentenceDiff';
import { visibleComparison } from './visibleComparison';

const percent = (rate: number): string => `${Math.round(rate * 100)}%`;

const DIGEST_NUMBER = /\d+(?:[.,]\d+)*/g;
const DIGEST_QUOTE = /"([^"\n]+)"|“([^”\n]+)”|‘([^’\n]+)’|「([^」\n]+)」|『([^』\n]+)』/g;

const PAIRED_KINDS: Record<string, true> = { '시간': true, '방향': true, '계절': true };
const NUMBER_TOKEN = /[0-9일이삼사오육칠팔구십백천만억조]/;
const TOKEN_EDGE = /^["“‘「『(]+|["”’」』).,!?]+$/gu;
const SURPLUS_TOKEN_MAX = 3;

function sentenceTokens(text: string): string[] {
  return text
    .split(/\s+/)
    .filter((token) => token !== '')
    .map((token) => token.replace(TOKEN_EDGE, ''))
    .filter((token) => token !== '');
}

function surplusTokens(before: string, after: string): string[] {
  const beforeTokens = sentenceTokens(before);
  return sentenceTokens(after).filter((token) => {
    const at = beforeTokens.indexOf(token);
    if (at < 0) return true;
    beforeTokens.splice(at, 1);
    return false;
  });
}

function surplusValues(kind: MeaningChange['kind'], before: string, after: string): string[] {
  const extract =
    kind === '숫자'
      ? (text: string) => [...text.matchAll(DIGEST_NUMBER)].map((match) => match[0].replace(/,/g, ''))
      : kind === '인용'
        ? (text: string) => [...text.matchAll(DIGEST_QUOTE)].map((match) => match.slice(1).find((group) => group !== undefined)!)
        : null;
  if (extract !== null) {
    const beforeValues = extract(before);
    const surplus = extract(after).filter((value) => {
      const at = beforeValues.indexOf(value);
      if (at < 0) return true;
      beforeValues.splice(at, 1);
      return false;
    });
    if (surplus.length > 0 || kind !== '숫자') return surplus;
    return surplusTokens(before, after).filter((token) => NUMBER_TOKEN.test(token)).slice(0, SURPLUS_TOKEN_MAX);
  }
  if (PAIRED_KINDS[kind]) return surplusTokens(before, after).slice(0, SURPLUS_TOKEN_MAX);
  return [];
}

function meaningChangeLabel(change: MeaningChange): string {
  const original = change.kind === '숫자' ? change.original.replace(/,/g, '') : change.original;
  const base = `${change.kind} "${original}"`;
  if (change.sentence === undefined) return base;
  const revised = surplusValues(change.kind, change.sentence.before, change.sentence.after ?? '');
  const head =
    revised.length > 0
      ? `${base} → ${revised.map((value) => `"${value}"`).join(', ')}`
      : change.sentence.after === null
        ? `${base} · 문장 없어짐`
        : base;
  return `${head} (문장 ${change.sentence.index})`;
}

const RATIO_WARNING_IDS: Record<string, true> = { 'M-COMMA': true, 'M-CONN-COMMA': true, 'M-OPENER': true };

function warningSignalValue(delta: WarningDelta, side: 'before' | 'after', present: boolean): string {
  if (!present) return '없음';
  const value = delta[side];
  return RATIO_WARNING_IDS[delta.id] ? `${Math.round(value * 100)}%` : `${value}`;
}

function warningSignalLine(comparison: Comparison): string {
  const beforeIds = new Set(comparison.before.warnings.map((warning) => warning.id));
  const afterIds = new Set(comparison.after.warnings.map((warning) => warning.id));
  return comparison.warningDeltas
    .map(
      (delta) =>
        `${delta.name} ${warningSignalValue(delta, 'before', beforeIds.has(delta.id))}→${warningSignalValue(delta, 'after', afterIds.has(delta.id))}`,
    )
    .join(', ');
}

function sentenceSummary(comparison: Comparison): string | null {
  const before = comparison.before.doc.proseSentences().map((sentence) => sentence.visible);
  const after = comparison.after.doc.proseSentences().map((sentence) => sentence.visible);
  if (before.length === 0 && after.length === 0) return null;
  const diff = sentenceDiff(before, after);
  const folds = diff.pairs.filter((pair) => pair.fold !== undefined);
  const merged = folds.filter((pair) => pair.fold!.kind === '합침').length;
  const split = folds.filter((pair) => pair.fold!.kind === '나눔').length;
  const parts = [describeSentenceDiff(diff)];
  if (merged > 0) parts.push(`합침 ${merged}쌍`);
  if (split > 0) parts.push(`나눔 ${split}쌍`);
  return `문장별 변경: ${parts.join(' · ')}`;
}

export function compareDigest(comparison: Comparison, ignored: ReadonlySet<string> = new Set()): string {
  const shown = visibleComparison(comparison, ignored);
  const after = shown.after;
  const scoreDelta = shown.scoreDelta;
  const ignoredNow = comparison.after.spans.length - after.spans.length;
  const lines: string[] = [
    `AI 티 전후 비교: ${shown.before.score.per100}점 → ${after.score.per100}점 (${scoreDelta > 0 ? '+' : ''}${scoreDelta})`,
    `변경률 ${shown.changeRateEstimated ? '약 ' : ''}${percent(shown.changeRate)} (${shown.changeLevel})`,
    shown.improved ? '판정: 개선' : '판정: 개선으로 보지 않음',
    `등급 ${shown.before.score.grade} → ${after.score.grade} · 걸린 곳 ${shown.before.spans.length} → ${after.spans.length}개${ignoredNow > 0 ? ` · 무시한 지적 ${ignoredNow}곳 뺌` : ''}`,
  ];
  const sentences = sentenceSummary(shown);
  if (sentences !== null) lines.push(sentences);
  if (shown.meaningChanges.length > 0) {
    lines.push(
      `의미 변경 의심: ${shown.meaningChanges.map((change) => meaningChangeLabel(change)).join(', ')}`,
    );
  }
  if (shown.newRestoreTells.length > 0) {
    lines.push(`새로 생긴 AI 티: ${shown.newRestoreTells.map((tell) => `${tell.text}(${tell.ruleId})`).join(', ')}`);
  }
  if (shown.warningDeltas.length > 0) {
    lines.push(`문서 신호: ${warningSignalLine(shown)}`);
  }
  lines.push(`줄어든 항목: ${shown.reduced.map((delta) => `${delta.ruleId} ${delta.before}→${delta.after}`).join(', ') || '없음'}`);
  lines.push(`새로 생긴 항목: ${shown.added.map((delta) => `${delta.ruleId} ${delta.before}→${delta.after}`).join(', ') || '없음'}`);
  const remaining = remainingRules(after);
  const warningNames = after.warnings.map((warning) => warning.name).join(', ');
  lines.push(
    remaining.length > 0
      ? `고친 글에 남은 AI 티: ${after.spans.length}곳 · ${remaining.map((rule) => `${rule.ruleId} ${rule.count}회`).join(', ')}${after.warnings.length > 0 ? ` · 문서 경고 ${after.warnings.length}건(${warningNames})` : ''}`
      : after.warnings.length > 0
        ? `고친 글에 남은 AI 티: 문장별 없음 · 문서 경고 ${after.warnings.length}건(${warningNames})`
        : '고친 글에 남은 AI 티: 없음',
  );
  return lines.join('\n');
}
