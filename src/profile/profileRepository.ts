import { type ProfileDraft, type ProfileFields, ProfileValidationError } from './profileModel';

export interface ProfileRepository {
  load(uid: string): Promise<ProfileFields>;
  save(uid: string, draft: ProfileDraft): Promise<ProfileFields>;
  remove(uid: string): Promise<void>;
}

const PROFILE_ERROR_MESSAGE = '프로필을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.';

const PROFILE_CODE_MESSAGES: Readonly<Record<string, string>> = {
  'permission-denied': '프로필에 접근할 권한이 없습니다.',
  unauthenticated: '로그인이 필요합니다. 다시 로그인해 주세요.',
  unavailable: '네트워크에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.',
  'deadline-exceeded': '응답이 늦어 요청을 마치지 못했습니다. 잠시 후 다시 시도해 주세요.',
  'not-found': '프로필을 찾을 수 없습니다. 이미 삭제되었을 수 있습니다.',
  'resource-exhausted': '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.',
};

const HANGUL = /[가-힣]/;

export function describeProfileError(error: unknown): string {
  try {
    if (error instanceof ProfileValidationError) return error.message;
    if (error !== null && typeof error === 'object' && 'code' in error) {
      const code = error.code;
      if (typeof code === 'string') {
        const mapped = PROFILE_CODE_MESSAGES[code.slice(code.lastIndexOf('/') + 1)];
        if (mapped !== undefined) return mapped;
      }
    }
    if (error instanceof Error && typeof error.message === 'string' && HANGUL.test(error.message)) {
      return error.message;
    }
  } catch {
    return PROFILE_ERROR_MESSAGE;
  }
  return PROFILE_ERROR_MESSAGE;
}
