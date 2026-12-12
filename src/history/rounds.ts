import type { Comparison } from '../compare/compare';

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
  if (text.length > ROUND_TEXT_MAX) {
    throw new RoundValidationError(`고친 글은 ${ROUND_TEXT_LABEL}자까지 저장할 수 있습니다.`);
  }
  if (!CHANGE_LEVELS.includes(draft.changeLevel)) throw new RoundValidationError('판정이 올바르지 않습니다.');
  return { ...draft, text };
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
    improved: comparison.improved,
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
  const rounded = Math.round(delta * 100) / 100;
  return `${rounded > 0 ? '+' : ''}${rounded}`;
}

export function formatRate(rate: number, estimated: boolean): string {
  const percent = Math.round(rate * 1000) / 10;
  return `${estimated ? '약 ' : ''}${percent}%`;
}
