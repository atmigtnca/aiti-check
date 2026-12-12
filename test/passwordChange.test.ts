import { describe, expect, it, vi } from 'vitest';
import { changePassword, type PasswordChange } from '../src/auth/passwordChange';
import { AuthError } from '../src/firebase/errors';

function planOf(overrides: Partial<PasswordChange> = {}): PasswordChange & { order: string[] } {
  const order: string[] = [];
  const plan = {
    current: 'secret123',
    next: 'newsecret456',
    confirm: 'newsecret456',
    reauthenticate: async () => {
      order.push('reauth');
    },
    update: async () => {
      order.push('update');
    },
    ...overrides,
    order,
  };
  return plan;
}

describe('로그인한 사용자의 비밀번호 변경', () => {
  it('지금 비밀번호를 확인한 뒤 새 비밀번호로 바꾼다', async () => {
    const plan = planOf();
    await changePassword(plan);
    expect(plan.order).toEqual(['reauth', 'update']);
  });

  it('지금 비밀번호가 틀리면 바꾸지 않는다', async () => {
    const plan = planOf({
      reauthenticate: async () => {
        throw new AuthError('auth/wrong-password');
      },
    });
    await expect(changePassword(plan)).rejects.toThrow('이메일 또는 비밀번호가 올바르지 않습니다.');
    expect(plan.order).toEqual([]);
  });

  it('새 비밀번호 확인이 다르면 확인부터 요구한다', async () => {
    const plan = planOf({ confirm: 'newsecret457' });
    await expect(changePassword(plan)).rejects.toThrow('새 비밀번호가 서로 다릅니다. 두 칸을 같게 적어 주세요.');
    expect(plan.order).toEqual([]);
  });

  it('지금 쓰는 비밀번호와 같은 값은 거절한다', async () => {
    const plan = planOf({ next: 'secret123', confirm: 'secret123' });
    await expect(changePassword(plan)).rejects.toThrow('지금 쓰는 비밀번호와 다른 비밀번호를 정해 주세요.');
    expect(plan.order).toEqual([]);
  });

  it('6자 미만 새 비밀번호는 서버에 보내기 전에 막는다', async () => {
    const plan = planOf({ next: 'short', confirm: 'short' });
    await expect(changePassword(plan)).rejects.toThrow('비밀번호는 6자 이상이어야 합니다.');
    expect(plan.order).toEqual([]);
  });

  it('바꾸기 실패를 호출한 쪽에 알린다', async () => {
    const update = vi.fn(async () => {
      throw new AuthError('auth/network-request-failed');
    });
    await expect(changePassword(planOf({ update }))).rejects.toThrow('네트워크에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.');
    expect(update).toHaveBeenCalledTimes(1);
  });
});
