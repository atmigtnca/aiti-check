import {
  type RuleSetDraft,
  type RuleSetEdit,
  RuleSetValidationError,
  type RuleSetRecord,
} from './ruleSetModel';

export interface RuleSetRepository {
  list(uid: string, email: string | null): Promise<RuleSetRecord[]>;
  create(uid: string, draft: RuleSetDraft): Promise<RuleSetRecord>;
  update(uid: string, id: string, edit: RuleSetEdit): Promise<RuleSetRecord>;
  remove(uid: string, id: string): Promise<void>;
  removeOwned(uid: string): Promise<void>;
}

const RULE_SET_ERROR_MESSAGE = '규칙을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.';

const RULE_SET_CODE_MESSAGES: Readonly<Record<string, string>> = {
  'permission-denied': '이 규칙에 접근할 권한이 없습니다.',
  unauthenticated: '로그인이 필요합니다. 다시 로그인해 주세요.',
  unavailable: '네트워크에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.',
  'deadline-exceeded': '응답이 늦어 요청을 마치지 못했습니다. 잠시 후 다시 시도해 주세요.',
  'not-found': '규칙을 찾을 수 없습니다. 이미 삭제되었을 수 있습니다.',
  'resource-exhausted': '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.',
};

export function describeRuleSetError(error: unknown): string {
  try {
    if (error instanceof RuleSetValidationError) return error.message;
    if (error !== null && typeof error === 'object' && 'code' in error) {
      const code = error.code;
      if (typeof code === 'string') {
        const mapped = RULE_SET_CODE_MESSAGES[code.slice(code.lastIndexOf('/') + 1)];
        if (mapped !== undefined) return mapped;
      }
    }
  } catch {
    return RULE_SET_ERROR_MESSAGE;
  }
  return RULE_SET_ERROR_MESSAGE;
}
