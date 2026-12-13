import type { Comparison } from '../compare/compare';
import { analyze } from '../engine/pipeline';
import type { Genre, Rule } from '../engine/types';

export const ROUND_TEXT_MAX = 20_000;
export const ROUND_TEXT_LABEL = ROUND_TEXT_MAX.toLocaleString('en-US');

export type ChangeLevel = '정상' | '경고' | '과윤문';
export const CHANGE_LEVELS: ChangeLevel[] = ['정상', '경고', '과윤문'];

export interface RoundDraft {
  text: string;
  beforeScore: number;
  afterScore: number;
  scoreDelta: number;
  changeRate: number;
  changeRateEstimated: boolean;
  changeLevel: ChangeLevel;
  improved: boolean;
}

export interface ComparisonRound extends RoundDraft {
  id: string;
  createdAt: number;
}

export class RoundValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RoundValidationError';
  }
}

function asText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function asNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

export function normalizeRoundDraft(draft: RoundDraft): RoundDraft {
  const text = draft.text;
  if (!text.trim()) throw new RoundValidationError('비교할 고친 글이 비어 있습니다.');
  if ([...text].length > ROUND_TEXT_MAX) {
    throw new RoundValidationError(`고친 글은 ${ROUND_TEXT_LABEL}자까지 저장할 수 있습니다.`);
  }
  if (!CHANGE_LEVELS.includes(draft.changeLevel)) throw new RoundValidationError('판정이 올바르지 않습니다.');
  return {
    text,
    beforeScore: asNumber(draft.beforeScore),
    afterScore: asNumber(draft.afterScore),
    scoreDelta: asNumber(draft.scoreDelta),
    changeRate: Math.min(1, Math.max(0, asNumber(draft.changeRate))),
    changeRateEstimated: draft.changeRateEstimated === true,
    changeLevel: draft.changeLevel,
    improved: draft.improved === true,
  };
}

export function roundImproved(comparison: Comparison): boolean {
  const warningDelta = comparison.after.warnings.length - comparison.before.warnings.length;
  const hitsDelta = comparison.after.spans.length - comparison.before.spans.length;
  return (
    comparison.meaningChanges.length === 0 &&
    (comparison.scoreDelta < 0 || (comparison.scoreDelta === 0 && warningDelta < 0 && hitsDelta <= 0))
  );
}

export function roundDraftOf(comparison: Comparison, text: string): RoundDraft {
  return normalizeRoundDraft({
    text,
    beforeScore: comparison.before.score.per100,
    afterScore: comparison.after.score.per100,
    scoreDelta: comparison.scoreDelta,
    changeRate: comparison.changeRate,
    changeRateEstimated: comparison.changeRateEstimated,
    changeLevel: comparison.changeLevel,
    improved: roundImproved(comparison),
  });
}

export function fromStoredRound(id: string, data: unknown): ComparisonRound {
  const stored = (data ?? {}) as Record<string, unknown>;
  const level = stored.changeLevel;
  return {
    id,
    text: asText(stored.text),
    beforeScore: asNumber(stored.beforeScore),
    afterScore: asNumber(stored.afterScore),
    scoreDelta: asNumber(stored.scoreDelta),
    changeRate: asNumber(stored.changeRate),
    changeRateEstimated: stored.changeRateEstimated === true,
    changeLevel: CHANGE_LEVELS.includes(level as ChangeLevel) ? (level as ChangeLevel) : '정상',
    improved: stored.improved === true,
    createdAt: asNumber(stored.createdAt),
  };
}

export function formatDelta(delta: number): string {
  const rounded = Math.round(asNumber(delta) * 100) / 100;
  return `${rounded > 0 ? '+' : ''}${rounded}`;
}

export type TrendDirection = '개선' | '정체' | '악화';

export interface RoundTrendStep {
  round: number;
  delta: number;
}

export interface RoundTrend {
  count: number;
  firstScore: number;
  latestScore: number;
  delta: number;
  direction: TrendDirection;
  bestIndex: number;
  bestScore: number;
  improvedCount: number;
  steps: RoundTrendStep[];
}

export function roundTrend(rounds: readonly ComparisonRound[]): RoundTrend | null {
  if (rounds.length === 0) return null;
  const scores = rounds.map((round) => asNumber(round.afterScore));
  const firstScore = scores[0];
  const latestScore = scores[scores.length - 1];
  const delta = Math.round((latestScore - firstScore) * 100) / 100;
  const bestIndex = scores.reduce((best, score, index) => (score < scores[best] ? index : best), 0);
  const steps = scores.slice(1).map((score, index) => ({
    round: index + 2,
    delta: Math.round((score - scores[index]) * 100) / 100,
  }));
  return {
    count: rounds.length,
    firstScore,
    latestScore,
    delta,
    direction: delta < 0 ? '개선' : delta > 0 ? '악화' : '정체',
    bestIndex: bestIndex + 1,
    bestScore: scores[bestIndex],
    improvedCount: rounds.filter((round) => round.improved).length,
    steps,
  };
}

export function describeRoundTrend(trend: RoundTrend): string {
  if (trend.count === 1) return `회차 1개 · 1회차 ${asNumber(trend.latestScore)}점`;
  const base =
    trend.direction === '개선'
      ? `회차 ${trend.count}개 · 1회차 ${asNumber(trend.firstScore)}점에서 마지막 ${asNumber(trend.latestScore)}점으로 ${Math.abs(asNumber(trend.delta))}점 줄었습니다`
      : trend.direction === '악화'
        ? `회차 ${trend.count}개 · 1회차 ${asNumber(trend.firstScore)}점에서 마지막 ${asNumber(trend.latestScore)}점으로 ${asNumber(trend.delta)}점 늘었습니다`
        : `회차 ${trend.count}개 · 1회차와 마지막이 모두 ${asNumber(trend.latestScore)}점입니다`;
  const reverses = trend.steps.some((step) => step.delta > 0) && trend.steps.some((step) => step.delta < 0);
  if (!reverses) return base;
  const changes = trend.steps.map((step) => `${step.round}회차 ${formatDelta(step.delta)}점`).join(' · ');
  return `${base} · 회차별 변화 ${changes}`;
}

export interface RoundRemaining {
  hitCount: number;
  ruleIds: string[];
  warningCount: number;
  warningIds: string[];
}

function topIds(counts: ReadonlyMap<string, number>, limit: number): string[] {
  const bounded = Number.isNaN(limit) ? 0 : Math.max(0, Math.floor(limit));
  return [...counts.entries()]
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .slice(0, bounded)
    .map(([id]) => id);
}

export function roundRemaining(text: string, genre: Genre, rules: readonly Rule[] = [], limit = 3): RoundRemaining {
  const result = analyze(text, genre, undefined, rules);
  const counts = new Map<string, number>();
  for (const span of result.spans) counts.set(span.ruleId, (counts.get(span.ruleId) ?? 0) + 1);
  const warningCounts = new Map<string, number>();
  for (const warning of result.warnings) warningCounts.set(warning.id, (warningCounts.get(warning.id) ?? 0) + 1);
  return {
    hitCount: result.spans.length + result.warnings.length,
    ruleIds: topIds(counts, limit),
    warningCount: result.warnings.length,
    warningIds: topIds(warningCounts, limit),
  };
}

export function formatRate(rate: number, estimated: boolean): string {
  const bounded = Math.min(1, Math.max(0, asNumber(rate)));
  const percent = Math.round(bounded * 1000) / 10;
  return `${estimated ? '약 ' : ''}${percent}%`;
}
