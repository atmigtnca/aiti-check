import { CheckStoreError } from '../firebase/errors';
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

export function describeRuleSetError(error: unknown): string {
  if (error instanceof RuleSetValidationError) return error.message;
  if (error instanceof CheckStoreError) {
    if (error.code === 'permission-denied') return '이 규칙에 접근할 권한이 없습니다.';
    return error.message;
  }
  return '규칙을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.';
}
