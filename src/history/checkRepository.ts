import { CheckStoreError, GENERIC_STORE_MESSAGE } from '../firebase/errors';
import { type CheckDraft, type CheckEdit, type CheckRecord, type CheckSummary, CheckValidationError } from './checkModel';

export interface CheckRepository {
  create(uid: string, draft: CheckDraft): Promise<CheckRecord>;
  list(uid: string): Promise<CheckSummary[]>;
  get(uid: string, id: string): Promise<CheckRecord | null>;
  update(uid: string, id: string, edit: CheckEdit): Promise<CheckRecord>;
  archive(uid: string, id: string): Promise<CheckRecord>;
  remove(uid: string, id: string): Promise<void>;
}

export function describeCheckError(error: unknown): string {
  if (error instanceof CheckValidationError) return error.message;
  if (error instanceof CheckStoreError) return error.message;
  return GENERIC_STORE_MESSAGE;
}
