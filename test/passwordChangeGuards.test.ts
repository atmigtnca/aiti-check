import { describe, expect, it, vi } from 'vitest';
import { changePassword } from '../src/auth/passwordChange';
import { passwordLengthOf } from '../src/firebase/passwordPolicy';

function planOf(over: Record<string, unknown> = {}) {
  return {
    current: 'oldpass1',
    next: 'newpass1',
    confirm: 'newpass1',
    reauthenticate: vi.fn(async () => undefined),
    update: vi.fn(async () => undefined),
    ...over,
  } as never;
}

describe('문자열이 아닌 비밀번호 값은 영어 TypeError 대신 한국어 오류를 준다', () => {
  it.each([
    ['null', null],
    ['숫자', 123456],
    ['undefined', undefined],
    ['객체', { toString: () => 'newpass1' }],
  ])('새 비밀번호가 %s이면 짧은 비밀번호 오류를 준다', async (_name, next) => {
    await expect(changePassword(planOf({ next, confirm: next }))).rejects.toThrow('비밀번호는 6자 이상이어야 합니다.');
  });

  it('계획 자체가 없으면 짧은 비밀번호 오류를 준다', async () => {
    await expect(changePassword(null as never)).rejects.toThrow('비밀번호는 6자 이상이어야 합니다.');
    await expect(changePassword(undefined as never)).rejects.toThrow('비밀번호는 6자 이상이어야 합니다.');
  });

  it('확인 칸이 문자열이 아니면 서로 다르다는 오류를 준다', async () => {
    await expect(changePassword(planOf({ confirm: 42 }))).rejects.toThrow('새 비밀번호가 서로 다릅니다.');
  });

  it('재인증·갱신 함수가 없으면 한국어 일반 오류를 준다', async () => {
    await expect(changePassword(planOf({ reauthenticate: null }))).rejects.toThrow('비밀번호를 바꾸지 못했습니다.');
    await expect(changePassword(planOf({ update: 'x' }))).rejects.toThrow('비밀번호를 바꾸지 못했습니다.');
  });

  it('문자열이 아닌 값의 길이는 0으로 센다', () => {
    expect(passwordLengthOf(null as never)).toBe(0);
    expect(passwordLengthOf(123456 as never)).toBe(0);
    expect(passwordLengthOf(undefined as never)).toBe(0);
    expect(passwordLengthOf('ab😀😀')).toBe(4);
  });

  it('온전한 변경은 그대로 통과한다', async () => {
    const plan = planOf();
    await changePassword(plan);
    expect(plan).toMatchObject({ current: 'oldpass1', next: 'newpass1' });
  });
});
