import { CheckStoreError, GENERIC_STORE_MESSAGE } from '../firebase/errors';
import { type CheckDraft, type CheckEdit, type CheckRecord, type CheckSummary, CheckValidationError } from './checkModel';
import { type ComparisonRound, type RoundDraft, RoundValidationError } from './rounds';

export interface CheckRepository {
  create(uid: string, draft: CheckDraft): Promise<CheckRecord>;
  list(uid: string): Promise<CheckSummary[]>;
  get(uid: string, id: string): Promise<CheckRecord | null>;
  update(uid: string, id: string, edit: CheckEdit): Promise<CheckRecord>;
  archive(uid: string, id: string): Promise<CheckRecord>;
  remove(uid: string, id: string): Promise<void>;
  saveRound(uid: string, checkId: string, draft: RoundDraft): Promise<ComparisonRound>;
  listRounds(uid: string, checkId: string): Promise<ComparisonRound[]>;
  removeRound(uid: string, checkId: string, roundId: string): Promise<void>;
  removeAll(uid: string): Promise<void>;
}

export function describeCheckError(error: unknown): string {
  if (error instanceof CheckValidationError) return error.message;
  if (error instanceof RoundValidationError) return error.message;
  if (error instanceof CheckStoreError) return error.message;
  return GENERIC_STORE_MESSAGE;
}
