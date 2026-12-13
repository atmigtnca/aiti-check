import type { Grade } from '../engine/score';
import { GENRES, type Genre } from '../engine/types';

export const MAX_TEXT_LENGTH = 20_000;
export const MAX_TITLE_LENGTH = 80;
export const MAX_MEMO_LENGTH = 500;
export const DEFAULT_TITLE_LENGTH = 30;
export const MAX_TOP_HITS = 10;
export const UNTITLED = '제목 없는 기록';
export const COPY_SUFFIX = ' 복사';

const TEXT_LENGTH_LABEL = MAX_TEXT_LENGTH.toLocaleString('en-US');

export interface TopHit {
  ruleId: string;
  label: string;
  sentence: number;
}

export interface CheckDraft {
  title?: string;
  memo?: string;
  genre: Genre;
  text: string;
  score: number;
  grade: Grade;
  hitCount: number;
  topHits: TopHit[];
}

export interface CheckFields {
  title: string;
  memo: string;
  genre: Genre;
  text: string;
  score: number;
  grade: Grade;
  hitCount: number;
  topHits: TopHit[];
  archived: boolean;
}

export interface CheckStored extends CheckFields {
  createdAt: number;
  updatedAt: number;
}

export interface CheckRecord extends CheckStored {
  id: string;
}

export interface CheckSummary {
  id: string;
  title: string;
  memo: string;
  genre: Genre;
  score: number;
  grade: Grade;
  hitCount: number;
  topHits: TopHit[];
  archived: boolean;
  createdAt: number;
}

export interface CheckEdit {
  title: string;
  memo: string;
}

export type CheckField = 'title' | 'memo' | 'text' | 'record';

export class CheckValidationError extends Error {
  constructor(
    readonly field: CheckField,
    message: string,
  ) {
    super(message);
    this.name = 'CheckValidationError';
  }
}

const GRADES: readonly Grade[] = ['낮음', '보통', '높음'];

function asText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function asNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function asCount(value: unknown): number {
  return Math.max(0, Math.trunc(asNumber(value)));
}

function asGenre(value: unknown): Genre {
  return GENRES.includes(value as Genre) ? (value as Genre) : '일반';
}

function asGrade(value: unknown): Grade {
  return GRADES.includes(value as Grade) ? (value as Grade) : '보통';
}

function asTopHits(value: unknown): TopHit[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, MAX_TOP_HITS).map((entry) => {
    const hit = (entry ?? {}) as Record<string, unknown>;
    return { ruleId: asText(hit.ruleId), label: asText(hit.label), sentence: asCount(hit.sentence) };
  });
}

function asObject(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object') {
    throw new CheckValidationError('record', '기록 형식이 올바르지 않습니다.');
  }
  return value as Record<string, unknown>;
}

export function defaultTitle(text: string): string {
  return [...text.trim()].slice(0, DEFAULT_TITLE_LENGTH).join('') || UNTITLED;
}

export function normalizeTitle(raw: string): string {
  const title = raw.trim();
  if (!title) throw new CheckValidationError('title', '제목을 입력해 주세요.');
  if ([...title].length > MAX_TITLE_LENGTH) {
    throw new CheckValidationError('title', `제목은 ${MAX_TITLE_LENGTH}자까지 쓸 수 있습니다.`);
  }
  return title;
}

export function normalizeMemo(raw: string): string {
  if ([...raw].length > MAX_MEMO_LENGTH) {
    throw new CheckValidationError('memo', `메모는 ${MAX_MEMO_LENGTH}자까지 쓸 수 있습니다.`);
  }
  return raw;
}

function normalizeText(raw: string): string {
  if (!raw) throw new CheckValidationError('text', '원문이 비어 있어 저장할 수 없습니다.');
  if ([...raw].length > MAX_TEXT_LENGTH) {
    throw new CheckValidationError('text', `원문이 ${TEXT_LENGTH_LABEL}자를 넘어 저장할 수 없습니다.`);
  }
  return raw;
}

export function normalizeDraft(draft: CheckDraft): CheckFields {
  const text = normalizeText(draft.text);
  return {
    title: normalizeTitle(draft.title === undefined ? defaultTitle(text) : draft.title),
    memo: normalizeMemo(draft.memo ?? ''),
    genre: asGenre(draft.genre),
    text,
    score: asNumber(draft.score),
    grade: asGrade(draft.grade),
    hitCount: asCount(draft.hitCount),
    topHits: asTopHits(draft.topHits),
    archived: false,
  };
}

export function normalizeEdit(edit: CheckEdit): CheckEdit {
  return { title: normalizeTitle(edit.title), memo: normalizeMemo(edit.memo) };
}

export function duplicateDraft(record: CheckRecord): CheckDraft {
  const room = MAX_TITLE_LENGTH - [...COPY_SUFFIX].length;
  const base = [...record.title].slice(0, room).join('').trim() || UNTITLED;
  return {
    title: `${base}${COPY_SUFFIX}`,
    memo: record.memo,
    genre: record.genre,
    text: record.text,
    score: record.score,
    grade: record.grade,
    hitCount: record.hitCount,
    topHits: record.topHits.map((hit) => ({ ...hit })),
  };
}

export function toStored(record: CheckRecord): CheckStored {
  return {
    title: record.title,
    memo: record.memo,
    genre: record.genre,
    text: record.text,
    score: record.score,
    grade: record.grade,
    hitCount: record.hitCount,
    topHits: record.topHits.map((hit) => ({ ...hit })),
    archived: record.archived,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export function fromStored(id: string, data: unknown): CheckRecord {
  const stored = asObject(data);
  const text = normalizeText(asText(stored.text));
  return {
    id,
    title: asText(stored.title).trim() || defaultTitle(text),
    memo: asText(stored.memo),
    genre: asGenre(stored.genre),
    text,
    score: asNumber(stored.score),
    grade: asGrade(stored.grade),
    hitCount: asCount(stored.hitCount),
    topHits: asTopHits(stored.topHits),
    archived: stored.archived === true,
    createdAt: asNumber(stored.createdAt),
    updatedAt: asNumber(stored.updatedAt),
  };
}

export function summaryOf(record: CheckRecord): CheckSummary {
  return {
    id: record.id,
    title: record.title,
    memo: record.memo,
    genre: record.genre,
    score: record.score,
    grade: record.grade,
    hitCount: record.hitCount,
    topHits: record.topHits.map((hit) => ({ ...hit })),
    archived: record.archived,
    createdAt: record.createdAt,
  };
}

export function summarize(id: string, createdAt: number, data: unknown): CheckSummary {
  const stored = asObject(data);
  return {
    id,
    title: asText(stored.title).trim() || UNTITLED,
    memo: asText(stored.memo).trim(),
    genre: asGenre(stored.genre),
    score: asNumber(stored.score),
    grade: asGrade(stored.grade),
    hitCount: asCount(stored.hitCount),
    topHits: asTopHits(stored.topHits),
    archived: stored.archived === true,
    createdAt,
  };
}

export function formatDay(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '';
  const day = new Date(ms);
  return `${day.getFullYear()}. ${day.getMonth() + 1}. ${day.getDate()}.`;
}
