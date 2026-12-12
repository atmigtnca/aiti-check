import { describe, expect, it, vi } from 'vitest';
import { AuthStore } from '../src/auth/authStore';
import type { FirebaseFacade } from '../src/firebase/facade';
import { AuthError } from '../src/firebase/errors';

function storeWith(sendPasswordReset: (email: string) => Promise<void>): AuthStore {
  const facade = {
    onAuthChanged: () => () => {},
    sendPasswordReset,
  } as unknown as FirebaseFacade;
  return new AuthStore(facade);
}

describe('비밀번호 재설정 요청', () => {
  it('앞뒤 공백을 지운 주소로 한 번만 보낸다', async () => {
    const send = vi.fn(async () => {});
    await storeWith(send).sendPasswordReset('  writer@example.com  ');
    expect(send.mock.calls).toEqual([['writer@example.com']]);
  });

  it('빈 이메일은 보내지 않고 입력을 요청한다', async () => {
    const send = vi.fn(async () => {});
    const error: unknown = await storeWith(send).sendPasswordReset('   ').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(AuthError);
    expect(error instanceof AuthError ? error.message : '').toBe('이메일을 입력해 주세요.');
    expect(send).not.toHaveBeenCalled();
  });

  it('보내기 실패를 호출한 쪽에 그대로 알린다', async () => {
    const store = storeWith(async () => {
      throw new AuthError('auth/network-request-failed');
    });
    await expect(store.sendPasswordReset('writer@example.com')).rejects.toThrow(
      '네트워크에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.',
    );
  });

  it('없는 계정도 보낸 것처럼 답해 가입 여부를 드러내지 않는다', async () => {
    const store = storeWith(async () => {
      throw new AuthError('auth/user-not-found');
    });
    await expect(store.sendPasswordReset('nobody@example.com')).resolves.toBeUndefined();
  });

  it('재설정 요청은 로그인 상태를 바꾸지 않는다', async () => {
    const store = storeWith(async () => {});
    await store.sendPasswordReset('writer@example.com');
    expect(store.getState()).toEqual({ status: 'restoring', user: null });
  });
});
