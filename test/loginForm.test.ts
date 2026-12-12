import { describe, expect, it } from 'vitest';
import { AuthError } from '../src/firebase/errors';
import {
  errorAction,
  passwordBlocksSubmit,
  passwordRuleNote,
  shortfallMessage,
  shortfallOf,
  trimmedEmail,
} from '../src/auth/loginForm';

describe('로그인·가입 화면의 입력 점검', () => {
  it('비밀번호가 짧으면 남은 자릿수를 센다', () => {
    expect(shortfallOf('')).toBe(0);
    expect(shortfallOf('12345')).toBe(1);
    expect(shortfallOf('123456')).toBe(0);
    expect(shortfallOf('1234567890')).toBe(0);
  });

  it('짧은 비밀번호 안내에 남은 자릿수를 적는다', () => {
    expect(shortfallMessage(1)).toBe('비밀번호는 6자 이상이어야 합니다. 1자 더 필요합니다.');
    expect(shortfallMessage(3)).toContain('3자 더 필요합니다.');
    expect(shortfallMessage(0)).toBeNull();
  });

  it('가입 화면은 규칙을 미리 알려 주고, 짧으면 남은 자릿수로 바꾼다', () => {
    expect(passwordRuleNote('signup', '')).toBe('비밀번호는 6자 이상이면 됩니다.');
    expect(passwordRuleNote('signup', 'abc')).toContain('3자 더 필요합니다.');
    expect(passwordRuleNote('signup', 'secret123')).toBe('비밀번호는 6자 이상이면 됩니다.');
    expect(passwordRuleNote('signin', 'secret123')).toBeNull();
    expect(passwordRuleNote('reset', 'abc')).toBeNull();
  });

  it('짧은 비밀번호는 제출을 잠그되 빈 칸은 잠그지 않는다', () => {
    expect(passwordBlocksSubmit('signup', '12345')).toBe(true);
    expect(passwordBlocksSubmit('signin', '123')).toBe(true);
    expect(passwordBlocksSubmit('signup', '123456')).toBe(false);
    expect(passwordBlocksSubmit('signup', '')).toBe(false);
    expect(passwordBlocksSubmit('reset', '123')).toBe(false);
  });

  it('이메일 앞뒤 공백을 지운다', () => {
    expect(trimmedEmail('  reader@example.com \n')).toBe('reader@example.com');
    expect(trimmedEmail('   ')).toBe('');
  });

  it('막힌 오류에 바로 할 수 있는 다음 단계를 붙인다', () => {
    expect(errorAction(new AuthError('auth/email-already-in-use'))).toEqual({ label: '로그인으로 이동', mode: 'signin' });
    expect(errorAction(new AuthError('auth/invalid-credential'))).toEqual({ label: '비밀번호 재설정', mode: 'reset' });
    expect(errorAction(new AuthError('auth/too-many-requests'))).toBeNull();
    expect(errorAction(new Error('그물'))).toBeNull();
    expect(errorAction(null)).toBeNull();
  });
});
