import { AuthError } from '../firebase/errors';
import { MIN_PASSWORD_LENGTH, passwordField, passwordLengthOf } from '../firebase/passwordPolicy';

export class PasswordChangeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PasswordChangeError';
  }
}

export interface PasswordChange {
  readonly current: string;
  readonly next: string;
  readonly confirm: string;
  readonly reauthenticate: (password: string) => Promise<void>;
  readonly update: (password: string) => Promise<void>;
}

export async function changePassword(plan: PasswordChange): Promise<void> {
  const current = passwordField(plan?.current);
  const next = passwordField(plan?.next);
  const confirm = passwordField(plan?.confirm);
  if (passwordLengthOf(next) < MIN_PASSWORD_LENGTH) throw new AuthError('auth/weak-password');
  if (next !== confirm) throw new PasswordChangeError('새 비밀번호가 서로 다릅니다. 두 칸을 같게 적어 주세요.');
  if (next === current) throw new PasswordChangeError('지금 쓰는 비밀번호와 다른 비밀번호를 정해 주세요.');
  if (typeof plan?.reauthenticate !== 'function' || typeof plan?.update !== 'function') {
    throw new PasswordChangeError('비밀번호를 바꾸지 못했습니다. 잠시 후 다시 시도해 주세요.');
  }
  await plan.reauthenticate(current);
  await plan.update(next);
}
