import { GENRES, type Genre } from '../engine/types';
import { hasExponentialBacktrackingShape } from '../engine/rules/customRule';
import { compileRegexWithUnicodeFallback } from '../engine/rules/regex';

export const RULE_NAME_MAX = 40;
export const RULE_PATTERN_MAX = 120;
export const RULE_PRESCRIPTION_MAX = 200;
export const RULE_EXAMPLE_MAX = 200;
export const RULE_MEMBER_MAX = 10;

export type RuleGenre = Genre | '전체';

export const RULE_GENRES: RuleGenre[] = ['전체', ...GENRES];

export interface RuleSetFields {
  ownerId: string;
  name: string;
  pattern: string;
  prescription: string;
  genre: RuleGenre;
  goodExample: string;
  badExample: string;
  shared: boolean;
  memberIds: string[];
}

export interface RuleSetDraft {
  name: string;
  pattern: string;
  prescription: string;
  genre: RuleGenre;
  goodExample: string;
  badExample: string;
}

export interface RuleSetRecord extends RuleSetFields {
  id: string;
  createdAt: number;
  updatedAt: number;
}

export interface RuleSetEdit extends RuleSetDraft {
  shared: boolean;
  memberIds: string[];
}

export type RuleSetField = 'name' | 'pattern' | 'prescription' | 'genre' | 'goodExample' | 'badExample' | 'member';

export class RuleSetValidationError extends Error {
  constructor(
    readonly field: RuleSetField,
    message: string,
  ) {
    super(message);
    this.name = 'RuleSetValidationError';
  }
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function trimmed(value: string, field: RuleSetField, label: string, max: number): string {
  const text = value.trim();
  if (!text) throw new RuleSetValidationError(field, `${label}을 입력해 주세요.`);
  if ([...text].length > max) throw new RuleSetValidationError(field, `${label}은 ${max}자까지 쓸 수 있습니다.`);
  return text;
}

export function compilePattern(source: string): RegExp {
  const text = source.trim();
  if (!text) throw new RuleSetValidationError('pattern', '정규식을 입력해 주세요.');
  if ([...text].length > RULE_PATTERN_MAX) {
    throw new RuleSetValidationError('pattern', `정규식은 ${RULE_PATTERN_MAX}자까지 쓸 수 있습니다.`);
  }
  let regex: RegExp;
  try {
    regex = compileRegexWithUnicodeFallback(text, 'g');
  } catch {
    throw new RuleSetValidationError('pattern', '정규식이 올바르지 않습니다. 괄호와 대괄호를 확인해 주세요.');
  }
  if (regex.test('')) throw new RuleSetValidationError('pattern', '빈 문자열과 맞는 정규식은 쓸 수 없습니다.');
  if (hasExponentialBacktrackingShape(text)) {
    throw new RuleSetValidationError(
      'pattern',
      '글을 검사하다 멈출 수 있는 정규식은 쓸 수 없습니다. 겹치는 갈래나 안쪽 수량을 바깥 수량으로 감싸지 마세요.',
    );
  }
  return regex;
}

export function normalizeMemberIds(raw: readonly string[]): string[] {
  const seen = new Set<string>();
  return raw
    .map((value) => value.trim().toLowerCase())
    .filter((value) => {
      if (!value || seen.has(value)) return false;
      if (!EMAIL.test(value)) throw new RuleSetValidationError('member', `이메일 형식이 아닙니다: ${value}`);
      seen.add(value);
      return true;
    })
    .slice(0, RULE_MEMBER_MAX);
}

export function normalizeRuleSetDraft(draft: RuleSetDraft): RuleSetDraft & { pattern: string } {
  const name = trimmed(draft.name, 'name', '규칙 이름', RULE_NAME_MAX);
  const pattern = trimmed(draft.pattern, 'pattern', '정규식', RULE_PATTERN_MAX);
  const prescription = trimmed(draft.prescription, 'prescription', '처방', RULE_PRESCRIPTION_MAX);
  const goodExample = trimmed(draft.goodExample, 'goodExample', '정답 예문', RULE_EXAMPLE_MAX);
  const badExample = trimmed(draft.badExample, 'badExample', '오답 예문', RULE_EXAMPLE_MAX);
  if (!RULE_GENRES.includes(draft.genre)) throw new RuleSetValidationError('genre', '장르가 올바르지 않습니다.');
  if (goodExample === badExample) throw new RuleSetValidationError('badExample', '정답과 오답 예문이 같습니다.');
  const regex = compilePattern(pattern);
  if (!regex.test(goodExample)) {
    throw new RuleSetValidationError('goodExample', '정답 예문이 이 정규식과 맞지 않습니다.');
  }
  regex.lastIndex = 0;
  if (regex.test(badExample)) {
    throw new RuleSetValidationError('badExample', '오답 예문이 이 정규식과 맞습니다. 걸리지 않아야 합니다.');
  }
  return { name, pattern, prescription, genre: draft.genre, goodExample, badExample };
}

export function draftFromRule(rule: RuleSetRecord): RuleSetDraft {
  return {
    name: rule.name,
    pattern: rule.pattern,
    prescription: rule.prescription,
    genre: rule.genre,
    goodExample: rule.goodExample,
    badExample: rule.badExample,
  };
}

export function editFromRule(rule: RuleSetRecord, draft: RuleSetDraft): RuleSetEdit {
  return { ...draft, shared: rule.shared, memberIds: rule.memberIds };
}

export function normalizeRuleSetEdit(edit: RuleSetEdit): RuleSetEdit {
  return {
    ...normalizeRuleSetDraft(edit),
    shared: edit.shared,
    memberIds: normalizeMemberIds(edit.memberIds),
  };
}

function asText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function asGenre(value: unknown): RuleGenre {
  return RULE_GENRES.includes(value as RuleGenre) ? (value as RuleGenre) : '전체';
}

export function fromStoredRuleSet(id: string, data: unknown): RuleSetRecord {
  const stored = (data ?? {}) as Record<string, unknown>;
  return {
    id,
    ownerId: asText(stored.ownerId),
    name: asText(stored.name),
    pattern: asText(stored.pattern),
    prescription: asText(stored.prescription),
    genre: asGenre(stored.genre),
    goodExample: asText(stored.goodExample),
    badExample: asText(stored.badExample),
    shared: stored.shared === true,
    memberIds: Array.isArray(stored.memberIds) ? stored.memberIds.map(asText).filter(Boolean) : [],
    createdAt: typeof stored.createdAt === 'number' ? stored.createdAt : 0,
    updatedAt: typeof stored.updatedAt === 'number' ? stored.updatedAt : 0,
  };
}
