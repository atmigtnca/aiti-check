import { describe, expect, it } from 'vitest';
import {
  AuthError,
  CheckStoreError,
  GENERIC_AUTH_MESSAGE,
  GENERIC_STORE_MESSAGE,
  translateAuthError,
  translateStoreError,
} from '../src/firebase/errors';

describe('깨진 오류 코드와 행동 값에도 한국어 문장이 성립한다', () => {
  it('문자열이 아닌 인증 코드는 일반 문구로 바꾼다', () => {
    expect(translateAuthError(null as never)).toBe(GENERIC_AUTH_MESSAGE);
    expect(translateAuthError(42 as never)).toBe(GENERIC_AUTH_MESSAGE);
    expect(translateAuthError({} as never)).toBe(GENERIC_AUTH_MESSAGE);
    expect(translateAuthError(['auth/invalid-email'] as never)).toBe(GENERIC_AUTH_MESSAGE);
  });

  it('깨진 행동 값은 불러오기 문장으로 대신한다', () => {
    expect(translateStoreError('nope', 'save-now' as never)).toBe(GENERIC_STORE_MESSAGE);
    expect(translateStoreError(null as never, null as never)).toBe(GENERIC_STORE_MESSAGE);
    expect(translateStoreError(undefined, 42 as never)).toBe(GENERIC_STORE_MESSAGE);
    expect(translateStoreError('nope', 'save')).toBe('기록을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    expect(translateStoreError('nope', 'delete')).toBe('기록을 삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.');
  });

  it('숫자 코드는 알려진 코드로 해석하지 않는다', () => {
    expect(translateStoreError(42 as never)).toBe(GENERIC_STORE_MESSAGE);
    expect(translateStoreError({ toString: () => 'permission-denied' } as never)).toBe(GENERIC_STORE_MESSAGE);
  });

  it('오류 객체의 코드와 행동은 문자열·알려진 값으로 다듬어진다', () => {
    expect(new AuthError(null as never).code).toBe('unknown');
    expect(new AuthError(42 as never).code).toBe('unknown');
    expect(new AuthError('').code).toBe('unknown');
    expect(new AuthError('auth/weak-password').code).toBe('auth/weak-password');
    const storeError = new CheckStoreError(null as never, 'save-now' as never);
    expect(storeError.code).toBe('unknown');
    expect(storeError.action).toBe('load');
    expect(storeError.message).toBe(GENERIC_STORE_MESSAGE);
    expect(new CheckStoreError('unavailable', 'save').action).toBe('save');
  });
});
