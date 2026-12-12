import { GENERIC_STORE_MESSAGE } from '../firebase/errors';
import { type ProfileDraft, type ProfileFields, ProfileValidationError } from './profileModel';

export interface ProfileRepository {
  load(uid: string): Promise<ProfileFields>;
  save(uid: string, draft: ProfileDraft): Promise<ProfileFields>;
  remove(uid: string): Promise<void>;
}

export function describeProfileError(error: unknown): string {
  if (error instanceof ProfileValidationError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return GENERIC_STORE_MESSAGE;
}
