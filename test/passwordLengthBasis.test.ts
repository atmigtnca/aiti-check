import { describe, expect, it } from 'vitest';
import { changePassword, type PasswordChange } from '../src/auth/passwordChange';
import { FirebaseFacade } from '../src/firebase/facade';

function planOf(next: string, order: string[]): PasswordChange {
  return {
    current: 'secret123',
    next,
    confirm: next,
    reauthenticate: async () => {
      order.push('reauth');
    },
    update: async () => {
      order.push('update');
    },
  };
}

describe('비밀번호 길이의 글자 수 기준', () => {
  it('이모지 3개는 여섯 자로 세지 않아 변경을 막는다', async () => {
    const order: string[] = [];
    await expect(changePassword(planOf('😀😀😀', order))).rejects.toThrow('비밀번호는 6자 이상이어야 합니다.');
    expect(order).toEqual([]);
  });

  it('영문자와 이모지가 섞인 네 글자도 변경을 막는다', async () => {
    const order: string[] = [];
    await expect(changePassword(planOf('ab😀😀', order))).rejects.toThrow('비밀번호는 6자 이상이어야 합니다.');
    expect(order).toEqual([]);
  });

  it('이모지 여섯 글자는 변경을 허용한다', async () => {
    const order: string[] = [];
    await changePassword(planOf('😀😀😀😀😀😀', order));
    expect(order).toEqual(['reauth', 'update']);
  });

  it('가입 전송 전에 이모지 세 글자를 막는다', async () => {
    const facade = new FirebaseFacade();
    await expect(facade.signUp('user@example.com', '😀😀😀')).rejects.toThrow('비밀번호는 6자 이상이어야 합니다.');
  });

  it('비밀번호 업데이트 전에 이모지 세 글자를 막는다', async () => {
    const facade = new FirebaseFacade();
    await expect(facade.updatePassword('😀😀😀')).rejects.toThrow('비밀번호는 6자 이상이어야 합니다.');
  });
});
