export const GENERIC_AUTH_MESSAGE = '로그인에 실패했습니다. 잠시 후 다시 시도해 주세요.';

const AUTH_MESSAGES: Readonly<Record<string, string>> = {
  'auth/invalid-email': '이메일 형식이 올바르지 않습니다.',
  'auth/missing-email': '이메일을 입력해 주세요.',
  'auth/missing-password': '비밀번호를 입력해 주세요.',
  'auth/invalid-credential': '이메일 또는 비밀번호가 올바르지 않습니다.',
  'auth/wrong-password': '이메일 또는 비밀번호가 올바르지 않습니다.',
  'auth/user-not-found': '이메일 또는 비밀번호가 올바르지 않습니다.',
  'auth/weak-password': '비밀번호는 6자 이상이어야 합니다.',
  'auth/email-already-in-use': '이미 가입된 이메일입니다. 로그인해 주세요.',
  'auth/network-request-failed': '네트워크에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.',
  'auth/too-many-requests': '시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.',
};

export function translateAuthError(code: string | undefined): string {
  if (code === undefined) return GENERIC_AUTH_MESSAGE;
  return AUTH_MESSAGES[code] ?? GENERIC_AUTH_MESSAGE;
}

/** 화면이 Firebase SDK 오류를 직접 다루지 않도록, 사용자 문구를 가진 오류로 바꾼다. */
export class AuthError extends Error {
  readonly code: string;

  constructor(code: string) {
    super(translateAuthError(code));
    this.name = 'AuthError';
    this.code = code;
  }
}

export function authErrorMessage(error: unknown): string {
  return error instanceof AuthError ? error.message : GENERIC_AUTH_MESSAGE;
}

export const GENERIC_STORE_MESSAGE = '기록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.';

const STORE_MESSAGES: Readonly<Record<string, string>> = {
  'permission-denied': '이 기록에 접근할 권한이 없습니다.',
  unauthenticated: '로그인이 필요합니다. 다시 로그인해 주세요.',
  unavailable: '네트워크에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.',
  'deadline-exceeded': '응답이 늦어 요청을 마치지 못했습니다. 잠시 후 다시 시도해 주세요.',
  'not-found': '기록을 찾을 수 없습니다. 이미 삭제되었을 수 있습니다.',
  'resource-exhausted': '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.',
};

export function translateStoreError(code: string | undefined): string {
  return code === undefined ? GENERIC_STORE_MESSAGE : (STORE_MESSAGES[code] ?? GENERIC_STORE_MESSAGE);
}

/** 기록 저장소 오류. 화면은 `message`만 보여 준다. */
export class CheckStoreError extends Error {
  readonly code: string;

  constructor(code: string | undefined) {
    super(translateStoreError(code));
    this.name = 'CheckStoreError';
    this.code = code ?? 'unknown';
  }
}
