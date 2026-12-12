import { describe, expect, it, vi } from 'vitest';
import { type AccountDeletion, purgeAndDeleteAccount } from '../src/auth/accountDeletion';
import { AuthError } from '../src/firebase/errors';

function planOf(overrides: Partial<AccountDeletion> = {}): AccountDeletion & { order: string[] } {
  const order: string[] = [];
  const plan = {
    uid: 'uid-1',
    email: 'writer@example.com',
    password: 'secret123',
    purgeChecks: async () => {
      order.push('checks');
    },
    purgeRuleSets: async () => {
      order.push('rules');
    },
    purgeProfile: async () => {
      order.push('profile');
    },
    reauthenticate: async () => {
      order.push('reauth');
    },
    deleteUser: async () => {
      order.push('user');
    },
    ...overrides,
    order,
  };
  return plan;
}

describe('계정과 데이터 지우기', () => {
  it('비밀번호를 확인한 뒤 기록과 규칙을 지우고 마지막에 계정을 지운다', async () => {
    const plan = planOf();
    await purgeAndDeleteAccount(plan);
    expect(plan.order).toEqual(['reauth', 'checks', 'rules', 'profile', 'user']);
  });

  it('비밀번호가 틀리면 아무것도 지우지 않는다', async () => {
    const plan = planOf({
      reauthenticate: async () => {
        throw new AuthError('auth/wrong-password');
      },
    });
    await expect(purgeAndDeleteAccount(plan)).rejects.toThrow('이메일 또는 비밀번호가 올바르지 않습니다.');
    expect(plan.order).toEqual([]);
  });

  it('기록을 지우다 실패하면 계정을 지우지 않는다', async () => {
    const plan = planOf({
      purgeChecks: async () => {
        throw new Error('permission-denied');
      },
    });
    await expect(purgeAndDeleteAccount(plan)).rejects.toThrow('permission-denied');
    expect(plan.order).toEqual(['reauth']);
  });

  it('계정 삭제 실패를 그대로 알린다', async () => {
    const plan = planOf({
      deleteUser: async () => {
        throw new AuthError('auth/network-request-failed');
      },
    });
    await expect(purgeAndDeleteAccount(plan)).rejects.toThrow('네트워크에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.');
    expect(plan.order).toEqual(['reauth', 'checks', 'rules', 'profile']);
  });
});
