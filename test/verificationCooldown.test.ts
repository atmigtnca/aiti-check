import { describe, expect, it } from 'vitest';
import { RESEND_COOLDOWN_MS, remainingSeconds, resendLabel } from '../src/auth/verificationCooldown';

const SENT = 1_700_000_000_000;

describe('인증 메일 다시 받기 기다림', () => {
  it('보낸 적이 없으면 기다리지 않는다', () => {
    expect(remainingSeconds(null, SENT)).toBe(0);
  });

  it('보낸 순간부터 60초를 세고 남은 초는 올림한다', () => {
    expect(RESEND_COOLDOWN_MS).toBe(60_000);
    expect(remainingSeconds(SENT, SENT)).toBe(60);
    expect(remainingSeconds(SENT, SENT + 500)).toBe(60);
    expect(remainingSeconds(SENT, SENT + 59_500)).toBe(1);
    expect(remainingSeconds(SENT, SENT + 60_000)).toBe(0);
  });

  it('시계가 뒤로 가도 60초를 넘기지 않는다', () => {
    expect(remainingSeconds(SENT, SENT - 5_000)).toBe(60);
  });

  it('보낸 시각이나 지금 시각이 숫자가 아니면 기다리지 않고 남은 초는 올림하고 정수 초로 적는다', () => {
    expect(remainingSeconds(Number.NaN, SENT)).toBe(0);
    expect(remainingSeconds(SENT, Number.NaN)).toBe(0);
    expect(resendLabel(Number.NaN, false)).toBe('인증 메일 받기');
    expect(resendLabel(2.7, false)).toBe('3초 뒤 다시 받기');
    expect(resendLabel(Infinity, false)).toBe('60초 뒤 다시 받기');
    expect(resendLabel(-3, false)).toBe('인증 메일 받기');
  });

  it('단추 이름이 남은 기다림을 초로 알려 주고 보내는 동안은 진행을 알린다', () => {
    expect(resendLabel(0, false)).toBe('인증 메일 받기');
    expect(resendLabel(42, false)).toBe('42초 뒤 다시 받기');
    expect(resendLabel(42, true)).toBe('보내는 중…');
  });
});
