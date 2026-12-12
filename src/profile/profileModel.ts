import { GENRES, type Genre } from '../engine/types';
import type { CheckSummary } from '../history/checkModel';
import { TARGETS, type Target } from '../prompt/promptBuilder';

export const MAX_DISPLAY_NAME_LENGTH = 40;
export const TOP_RULE_LIMIT = 5;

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

export interface FrequentRule {
  ruleId: string;
  name: string;
  count: number;
}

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
  if (displayName.length > MAX_DISPLAY_NAME_LENGTH) {
    throw new ProfileValidationError('displayName', `표시 이름은 ${MAX_DISPLAY_NAME_LENGTH}자까지 쓸 수 있습니다.`);
  }
  return {
    displayName,
    defaultGenre: asGenre(raw.defaultGenre),
    defaultTarget: asTarget(raw.defaultTarget),
  };
}

export function profileFromStored(data: unknown): ProfileFields {
  const stored = asRecord(data);
  const draft = normalizeProfile({
    displayName: stored.displayName,
    defaultGenre: stored.defaultGenre,
    defaultTarget: stored.defaultTarget,
  });
  return {
    ...draft,
    createdAt: typeof stored.createdAt === 'number' ? stored.createdAt : 0,
    updatedAt: typeof stored.updatedAt === 'number' ? stored.updatedAt : 0,
  };
}

export function frequentRules(records: readonly CheckSummary[]): FrequentRule[] {
  const byRule = new Map<string, FrequentRule>();
  for (const record of records) {
    for (const hit of record.topHits) {
      const current = byRule.get(hit.ruleId);
      if (current) current.count += 1;
      else byRule.set(hit.ruleId, { ruleId: hit.ruleId, name: hit.label, count: 1 });
    }
  }
  return [...byRule.values()]
    .sort((a, b) => b.count - a.count || a.ruleId.localeCompare(b.ruleId))
    .slice(0, TOP_RULE_LIMIT);
}
