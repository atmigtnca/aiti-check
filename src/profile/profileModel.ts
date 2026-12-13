import { GENRES, type Genre } from '../engine/types';
import { TARGETS, type Target } from '../prompt/promptBuilder';

export const MAX_DISPLAY_NAME_LENGTH = 40;

export interface ProfileDraft {
  displayName: string;
  defaultGenre: Genre;
  defaultTarget: Target;
}

export interface ProfileFields extends ProfileDraft {
  createdAt: number;
  updatedAt: number;
}

export type ProfileField = 'displayName';

export class ProfileValidationError extends Error {
  constructor(
    readonly field: ProfileField,
    message: string,
  ) {
    super(message);
    this.name = 'ProfileValidationError';
  }
}

export const DEFAULT_PROFILE: ProfileDraft = {
  displayName: '',
  defaultGenre: '일반',
  defaultTarget: 'ChatGPT',
};

function asGenre(value: unknown): Genre {
  return typeof value === 'string' && (GENRES as readonly string[]).includes(value) ? (value as Genre) : DEFAULT_PROFILE.defaultGenre;
}

function asTarget(value: unknown): Target {
  return typeof value === 'string' && (TARGETS as readonly string[]).includes(value) ? (value as Target) : DEFAULT_PROFILE.defaultTarget;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

export function normalizeProfile(raw: Partial<Record<keyof ProfileDraft, unknown>>): ProfileDraft {
  const displayName = typeof raw.displayName === 'string' ? raw.displayName.trim() : '';
  if ([...displayName].length > MAX_DISPLAY_NAME_LENGTH) {
    throw new ProfileValidationError('displayName', `표시 이름은 ${MAX_DISPLAY_NAME_LENGTH}자까지 쓸 수 있습니다.`);
  }
  return {
    displayName,
    defaultGenre: asGenre(raw.defaultGenre),
    defaultTarget: asTarget(raw.defaultTarget),
  };
}

function storedDisplayName(value: unknown): string {
  if (typeof value !== 'string') return '';
  return [...value.trim()].slice(0, MAX_DISPLAY_NAME_LENGTH).join('');
}

export function profileFromStored(data: unknown): ProfileFields {
  const stored = asRecord(data);
  const draft = normalizeProfile({
    displayName: storedDisplayName(stored.displayName),
    defaultGenre: stored.defaultGenre,
    defaultTarget: stored.defaultTarget,
  });
  return {
    ...draft,
    createdAt: typeof stored.createdAt === 'number' ? stored.createdAt : 0,
    updatedAt: typeof stored.updatedAt === 'number' ? stored.updatedAt : 0,
  };
}

