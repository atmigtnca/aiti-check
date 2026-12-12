import { CheckStoreError, GENERIC_STORE_MESSAGE } from '../firebase/errors';
import { type CheckDraft, type CheckEdit, type CheckRecord, type CheckSummary, CheckValidationError } from './checkModel';

/** 화면은 이 인터페이스만 안다. 저장 매체는 구현이 정한다. */
export interface CheckRepository {
  create(uid: string, draft: CheckDraft): Promise<CheckRecord>;
  list(uid: string): Promise<CheckSummary[]>;
  get(uid: string, id: string): Promise<CheckRecord | null>;
  update(uid: string, id: string, edit: CheckEdit): Promise<CheckRecord>;
  remove(uid: string, id: string): Promise<void>;
}

/** 저장소 오류를 화면 문구로 바꾼다. */
export function describeCheckError(error: unknown): string {
  if (error instanceof CheckValidationError) return error.message;
  if (error instanceof CheckStoreError) return error.message;
  return GENERIC_STORE_MESSAGE;
}
