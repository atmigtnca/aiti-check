import { AuthError } from '../firebase/errors';
import { MIN_PASSWORD_LENGTH, passwordLengthOf } from '../firebase/passwordPolicy';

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
  if (passwordLengthOf(plan.next) < MIN_PASSWORD_LENGTH) throw new AuthError('auth/weak-password');
  if (plan.next !== plan.confirm) throw new PasswordChangeError('새 비밀번호가 서로 다릅니다. 두 칸을 같게 적어 주세요.');
  if (plan.next === plan.current) throw new PasswordChangeError('지금 쓰는 비밀번호와 다른 비밀번호를 정해 주세요.');
  await plan.reauthenticate(plan.current);
  await plan.update(plan.next);
}
