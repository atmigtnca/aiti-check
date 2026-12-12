import { GENRES, type Genre } from '../engine/types';

export const DRAFT_STORAGE_KEY = 'aiti-check.draft';
const MAX_DRAFT_TEXT = 200_000;

export interface DraftSnapshot {
  text: string;
  genre: Genre;
  revised: string;
}

export interface DraftStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function isGenre(value: unknown): value is Genre {
  return typeof value === 'string' && (GENRES as string[]).includes(value);
}

function bounded(value: string): string {
  return value.slice(0, MAX_DRAFT_TEXT);
}

function isBlank(snapshot: DraftSnapshot): boolean {
  return snapshot.text.trim() === '' && snapshot.revised.trim() === '';
}

export function readDraft(storage: DraftStorage): DraftSnapshot | null {
  let raw: string | null;
  try {
    raw = storage.getItem(DRAFT_STORAGE_KEY);
  } catch {
    return null;
  }
  if (raw === null) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const record = parsed as Record<string, unknown>;
    if (typeof record.text !== 'string' || typeof record.revised !== 'string' || !isGenre(record.genre)) return null;
    const snapshot = { text: bounded(record.text), genre: record.genre, revised: bounded(record.revised) };
    return isBlank(snapshot) ? null : snapshot;
  } catch {
    return null;
  }
}

export function writeDraft(storage: DraftStorage, snapshot: DraftSnapshot): void {
  try {
    if (isBlank(snapshot)) {
      storage.removeItem(DRAFT_STORAGE_KEY);
      return;
    }
    storage.setItem(
      DRAFT_STORAGE_KEY,
      JSON.stringify({ text: bounded(snapshot.text), genre: snapshot.genre, revised: bounded(snapshot.revised) }),
    );
  } catch {
    return;
  }
}

export function clearDraft(storage: DraftStorage): void {
  try {
    storage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    return;
  }
}
