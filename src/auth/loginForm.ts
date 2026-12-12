import { MIN_PASSWORD_LENGTH } from '../firebase/passwordPolicy';
import { AuthError } from '../firebase/errors';

export type LoginMode = 'signin' | 'signup' | 'reset';

export interface ModeAction {
  readonly label: string;
  readonly mode: LoginMode;
}

const ERROR_MODES: Readonly<Record<string, ModeAction>> = {
  'auth/email-already-in-use': { label: '로그인으로 이동', mode: 'signin' },
  'auth/invalid-credential': { label: '비밀번호 재설정', mode: 'reset' },
  'auth/wrong-password': { label: '비밀번호 재설정', mode: 'reset' },
  'auth/user-not-found': { label: '가입하기', mode: 'signup' },
};

export function trimmedEmail(value: string): string {
  return value.trim();
}

export function shortfallOf(password: string): number {
  if (password.length === 0) return 0;
  return Math.max(MIN_PASSWORD_LENGTH - password.length, 0);
}

export function shortfallMessage(missing: number): string | null {
  if (missing <= 0) return null;
  return `비밀번호는 ${MIN_PASSWORD_LENGTH}자 이상이어야 합니다. ${missing}자 더 필요합니다.`;
}

export function passwordRuleNote(mode: LoginMode, password: string): string | null {
  if (mode === 'reset') return null;
  const missing = shortfallOf(password);
  if (missing > 0) return shortfallMessage(missing);
  if (mode === 'signup') return `비밀번호는 ${MIN_PASSWORD_LENGTH}자 이상이면 됩니다.`;
  return null;
}

export function passwordBlocksSubmit(mode: LoginMode, password: string): boolean {
  return mode !== 'reset' && shortfallOf(password) > 0;
}

export function errorAction(error: unknown): ModeAction | null {
  if (!(error instanceof AuthError)) return null;
  return ERROR_MODES[error.code] ?? null;
}
