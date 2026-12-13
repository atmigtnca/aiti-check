import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { FirebaseFacade } from '../../src/firebase/facade';
import { AuthError } from '../../src/firebase/errors';

const SHARED_CREDENTIAL_MESSAGE = '이메일 또는 비밀번호가 올바르지 않습니다.';
const PASSWORD = 'secret123';
const facade = new FirebaseFacade();
let existingEmail = '';

function freshEmail(): string {
  return `user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

beforeAll(async () => {
  existingEmail = freshEmail();
  await facade.signUp(existingEmail, PASSWORD);
  await facade.signOut();
});

afterEach(async () => {
  await facade.signOut();
});

describe('에뮬레이터 인증', () => {
  it('가입하면 현재 사용자의 이메일이 입력과 같다', async () => {
    const email = freshEmail();
    const user = await facade.signUp(email, PASSWORD);
    expect(user.email).toBe(email);
    expect((await facade.currentUser())?.email).toBe(email);
  });

  it('로그아웃하면 현재 사용자가 없다', async () => {
    await facade.signIn(existingEmail, PASSWORD);
    expect(await facade.currentUser()).not.toBeNull();
    await facade.signOut();
    expect(await facade.currentUser()).toBeNull();
  });

  it('같은 계정으로 다시 로그인할 수 있다', async () => {
    const user = await facade.signIn(existingEmail, PASSWORD);
    expect(user.email).toBe(existingEmail);
    expect((await facade.currentUser())?.uid).toBe(user.uid);
  });

  it('틀린 비밀번호를 계정 존재 여부를 숨긴 문구로 거절한다', async () => {
    await expect(facade.signIn(existingEmail, 'wrong-password')).rejects.toThrow(SHARED_CREDENTIAL_MESSAGE);
  });

  it('이미 있는 이메일의 재가입을 거절한다', async () => {
    await expect(facade.signUp(existingEmail, PASSWORD)).rejects.toThrow('이미 가입된 이메일입니다. 로그인해 주세요.');
  });

  it('6자 미만 비밀번호를 거절한다', async () => {
    await expect(facade.signUp(freshEmail(), 'short')).rejects.toThrow('비밀번호는 6자 이상이어야 합니다.');
  });

  it('잘못된 이메일 형식을 번역 문구로 거절한다', async () => {
    const error: unknown = await facade.signIn('not-an-email', PASSWORD).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(AuthError);
    expect(error instanceof AuthError ? error.message : '').toBe('이메일 형식이 올바르지 않습니다.');
  });
});

describe('에뮬레이터 비밀번호 재설정', () => {
  it('가입한 이메일로 재설정 요청을 받는다', async () => {
    await expect(facade.sendPasswordReset(existingEmail)).resolves.toBeUndefined();
  });

  it('없는 이메일은 계정 존재를 숨긴 오류로 거절한다', async () => {
    await expect(facade.sendPasswordReset(freshEmail())).rejects.toThrow(SHARED_CREDENTIAL_MESSAGE);
  });
});
