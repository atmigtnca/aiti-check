import { describe, expect, it } from 'vitest';
import { type AccountDeletion, purgeAndDeleteAccount } from '../src/auth/accountDeletion';

const MESSAGE = '계정을 지우지 못했습니다. 잠시 후 다시 시도해 주세요.';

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

describe('계정 지우기 계획 안전장치', () => {
  it('계획 자체가 없으면 아무 단계도 부르지 않고 거부한다', async () => {
    await expect(purgeAndDeleteAccount(null as unknown as AccountDeletion)).rejects.toThrow(MESSAGE);
  });

  it('단계 함수가 빠지면 지우는 도중 멈추지 않고 처음부터 거부한다', async () => {
    const plan = planOf({ purgeProfile: undefined as unknown as AccountDeletion['purgeProfile'] });
    await expect(purgeAndDeleteAccount(plan)).rejects.toThrow(MESSAGE);
    expect(plan.order).toEqual([]);
  });

  it('식별자와 인증 값이 깨지면 아무 단계도 부르지 않고 거부한다', async () => {
    for (const overrides of [
      { uid: '' },
      { uid: 123 as unknown as string },
      { email: null as unknown as string },
      { password: 42 as unknown as string },
    ]) {
      const plan = planOf(overrides);
      await expect(purgeAndDeleteAccount(plan)).rejects.toThrow(MESSAGE);
      expect(plan.order).toEqual([]);
    }
  });

  it('정상 계획은 종전과 같이 끝까지 지운다', async () => {
    const plan = planOf();
    await purgeAndDeleteAccount(plan);
    expect(plan.order).toEqual(['reauth', 'checks', 'rules', 'profile', 'user']);
  });
});
