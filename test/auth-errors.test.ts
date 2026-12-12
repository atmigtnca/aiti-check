import { describe, expect, it } from 'vitest';
import { AuthError, GENERIC_AUTH_MESSAGE, authErrorMessage, translateAuthError } from '../src/firebase/errors';

const SHARED_CREDENTIAL_MESSAGE = '이메일 또는 비밀번호가 올바르지 않습니다.';

describe('인증 오류 번역', () => {
  it('잘못된 이메일 형식을 알린다', () => {
    expect(translateAuthError('auth/invalid-email')).toBe('이메일 형식이 올바르지 않습니다.');
  });

  it('틀린 비밀번호와 없는 계정을 같은 문구로 숨긴다', () => {
    expect(translateAuthError('auth/wrong-password')).toBe(SHARED_CREDENTIAL_MESSAGE);
    expect(translateAuthError('auth/user-not-found')).toBe(SHARED_CREDENTIAL_MESSAGE);
    expect(translateAuthError('auth/invalid-credential')).toBe(SHARED_CREDENTIAL_MESSAGE);
  });

  it('약한 비밀번호는 6자 기준을 말한다', () => {
    expect(translateAuthError('auth/weak-password')).toBe('비밀번호는 6자 이상이어야 합니다.');
  });

  it('이미 있는 이메일은 로그인으로 안내한다', () => {
    expect(translateAuthError('auth/email-already-in-use')).toBe('이미 가입된 이메일입니다. 로그인해 주세요.');
  });

  it('네트워크 오류를 알린다', () => {
    expect(translateAuthError('auth/network-request-failed')).toBe('네트워크에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.');
  });

  it('너무 많은 시도를 알린다', () => {
    expect(translateAuthError('auth/too-many-requests')).toBe('시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.');
  });

  it('모르는 코드는 일반 문구로 처리한다', () => {
    expect(translateAuthError('auth/something-new')).toBe(GENERIC_AUTH_MESSAGE);
    expect(translateAuthError(undefined)).toBe(GENERIC_AUTH_MESSAGE);
  });

  it('AuthError는 번역 문구와 코드를 함께 가진다', () => {
    const error = new AuthError('auth/weak-password');
    expect(error.message).toBe('비밀번호는 6자 이상이어야 합니다.');
    expect(error.code).toBe('auth/weak-password');
  });

  it('화면용 오류 문구는 번역된 오류만 그대로 쓰고 나머지는 일반 문구다', () => {
    expect(authErrorMessage(new AuthError('auth/network-request-failed'))).toBe('네트워크에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.');
    expect(authErrorMessage(new Error('boom'))).toBe(GENERIC_AUTH_MESSAGE);
    expect(authErrorMessage('문자열 오류')).toBe(GENERIC_AUTH_MESSAGE);
  });
});
