import { describe, expect, it } from 'vitest';
import { connectionNotice, retryPlan, waitsForConnection } from '../src/ui/retryPolicy';

describe('네트워크 오류에서 연결이 돌아오기를 기다린다', () => {
  it('연결 문제로 실패한 코드만 연결을 기다린다', () => {
    expect(waitsForConnection('unavailable')).toBe(true);
    expect(waitsForConnection('deadline-exceeded')).toBe(true);
    expect(waitsForConnection('permission-denied')).toBe(false);
    expect(waitsForConnection('not-found')).toBe(false);
    expect(waitsForConnection('unknown')).toBe(false);
  });

  it('연결이 끊긴 동안은 기다리고, 연결되면 바로 다시 부른다', () => {
    expect(retryPlan('unavailable', false)).toBe('wait-for-connection');
    expect(retryPlan('unavailable', true)).toBe('retry-now');
  });

  it('연결 문제가 아닌 오류는 연결 상태와 상관없이 직접 다시 시도한다', () => {
    expect(retryPlan('unknown', false)).toBe('manual');
    expect(retryPlan('unknown', true)).toBe('manual');
    expect(retryPlan('permission-denied', true)).toBe('manual');
  });

  it('기다리는 동안만 연결 안내를 보여 준다', () => {
    expect(connectionNotice('wait-for-connection')).toBe('인터넷 연결을 기다리는 중입니다. 연결되면 이 화면을 다시 불러옵니다.');
    expect(connectionNotice('retry-now')).toBeNull();
    expect(connectionNotice('manual')).toBeNull();
  });
});
