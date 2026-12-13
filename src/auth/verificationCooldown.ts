export const RESEND_COOLDOWN_MS = 60_000;

export function remainingSeconds(sentAt: number | null, now: number): number {
  if (sentAt === null || !Number.isFinite(sentAt) || !Number.isFinite(now)) return 0;
  const left = sentAt + RESEND_COOLDOWN_MS - now;
  if (left <= 0) return 0;
  return Math.min(RESEND_COOLDOWN_MS / 1000, Math.ceil(left / 1000));
}

export function resendLabel(remaining: number, pending: boolean): string {
  if (pending) return '보내는 중…';
  const seconds =
    remaining === Infinity
      ? RESEND_COOLDOWN_MS / 1000
      : typeof remaining === 'number' && Number.isFinite(remaining)
        ? Math.min(RESEND_COOLDOWN_MS / 1000, Math.max(0, Math.ceil(remaining)))
        : 0;
  return seconds > 0 ? `${seconds}초 뒤 다시 받기` : '인증 메일 받기';
}
