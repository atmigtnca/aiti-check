import type { Grade } from '../engine/score';
import { GENRES, type Genre } from '../engine/types';

/** 저장 한도. 원문이 이 길이를 넘으면 저장하지 않는다. */
export const MAX_TEXT_LENGTH = 20_000;
export const MAX_TITLE_LENGTH = 80;
export const MAX_MEMO_LENGTH = 500;
export const DEFAULT_TITLE_LENGTH = 30;
export const MAX_TOP_HITS = 10;
export const UNTITLED = '제목 없는 기록';

const TEXT_LENGTH_LABEL = MAX_TEXT_LENGTH.toLocaleString('en-US');

export interface TopHit {
  ruleId: string;
  label: string;
  sentence: number;
}

/** 화면이 저장소에 넘기는 값. 제목·메모를 비우면 기본값을 채운다. */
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

/** 저장 형식. 시각은 저장소가 서버 시각으로 채운다. */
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
  /** epoch 밀리초. */
  createdAt: number;
  updatedAt: number;
}

/** 화면 모델. */
export interface CheckRecord extends CheckStored {
  id: string;
}

/** 목록에 필요한 값만 담는다. 원문은 담지 않는다. */
export interface CheckSummary {
  id: string;
  title: string;
  genre: Genre;
  score: number;
  grade: Grade;
  createdAt: number;
}

export interface CheckEdit {
  title: string;
  memo: string;
}

export type CheckField = 'title' | 'memo' | 'text' | 'record';

/** 화면에 그대로 보여 줄 수 있는 검사 오류. */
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

/** 원문 앞 30자. 앞뒤 공백은 버린다. */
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
  if (raw.length > MAX_MEMO_LENGTH) {
    throw new CheckValidationError('memo', `메모는 ${MAX_MEMO_LENGTH}자까지 쓸 수 있습니다.`);
  }
  return raw;
}

function normalizeText(raw: string): string {
  if (!raw) throw new CheckValidationError('text', '원문이 비어 있어 저장할 수 없습니다.');
  if (raw.length > MAX_TEXT_LENGTH) {
    throw new CheckValidationError('text', `원문이 ${TEXT_LENGTH_LABEL}자를 넘어 저장할 수 없습니다.`);
  }
  return raw;
}

/** 저장 전 검사. 화면 모델 → 저장 형식. */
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

/** 수정은 제목·메모만 받는다. */
export function normalizeEdit(edit: CheckEdit): CheckEdit {
  return { title: normalizeTitle(edit.title), memo: normalizeMemo(edit.memo) };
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

/** 저장 형식 → 화면 모델. 빠진 값은 화면이 쓸 수 있는 기본값으로 채운다. */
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
    genre: record.genre,
    score: record.score,
    grade: record.grade,
    createdAt: record.createdAt,
  };
}

/** 목록용 요약. 원문을 복사하지 않고 필요한 필드만 읽는다. */
export function summarize(id: string, createdAt: number, data: unknown): CheckSummary {
  const stored = asObject(data);
  return {
    id,
    title: asText(stored.title).trim() || UNTITLED,
    genre: asGenre(stored.genre),
    score: asNumber(stored.score),
    grade: asGrade(stored.grade),
    createdAt,
  };
}

export function formatDay(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '';
  const day = new Date(ms);
  return `${day.getFullYear()}. ${day.getMonth() + 1}. ${day.getDate()}.`;
}
