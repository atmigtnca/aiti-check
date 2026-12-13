import { describe, expect, it, vi } from 'vitest';
import { AuthStore } from '../src/auth/authStore';
import type { AuthUser, FirebaseFacade } from '../src/firebase/facade';
import { AuthError } from '../src/firebase/errors';

const USER: AuthUser = { uid: 'uid-1', email: 'writer@example.com', emailVerified: false, createdAt: null };
const VERIFIED: AuthUser = { ...USER, emailVerified: true };

function storeWith(overrides: Partial<FirebaseFacade>): AuthStore {
  const facade = {
    onAuthChanged: (callback: (user: AuthUser | null) => void) => {
      callback(USER);
      return () => {};
    },
    ...overrides,
  } as unknown as FirebaseFacade;
  return new AuthStore(facade);
}

describe('이메일 인증', () => {
  it('인증 메일 보내기를 파사드에 넘긴다', async () => {
    const sendEmailVerification = vi.fn(async () => {});
    await storeWith({ sendEmailVerification }).sendVerificationEmail();
    expect(sendEmailVerification).toHaveBeenCalledTimes(1);
  });

  it('인증 확인이 새 사용자 정보로 상태를 바꾼다', async () => {
    const store = storeWith({ reloadCurrentUser: async () => VERIFIED });
    expect(store.getState().user?.emailVerified).toBe(false);
    await store.refreshVerification();
    expect(store.getState().user?.emailVerified).toBe(true);
  });

  it('아직 인증되지 않은 사용자는 그대로 돌려준다', async () => {
    const store = storeWith({ reloadCurrentUser: async () => USER });
    await expect(store.refreshVerification()).resolves.toEqual(USER);
    expect(store.getState().user?.emailVerified).toBe(false);
  });

  it('메일 보내기 실패를 호출한 쪽에 알린다', async () => {
    const store = storeWith({
      sendEmailVerification: async () => {
        throw new AuthError('auth/too-many-requests');
      },
    });
    await expect(store.sendVerificationEmail()).rejects.toThrow('시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.');
  });
});
