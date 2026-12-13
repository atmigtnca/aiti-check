export type RetryPlan = 'wait-for-connection' | 'retry-now' | 'manual';

const CONNECTION_CODES: Readonly<Record<string, true>> = {
  unavailable: true,
  'deadline-exceeded': true,
};

export function waitsForConnection(code: string): boolean {
  return CONNECTION_CODES[code] === true;
}

export function retryPlan(code: string, online: boolean): RetryPlan {
  if (!waitsForConnection(code)) return 'manual';
  return online ? 'retry-now' : 'wait-for-connection';
}

export function connectionNotice(plan: RetryPlan): string | null {
  return plan === 'wait-for-connection' ? '인터넷 연결을 기다리는 중입니다. 연결되면 이 화면을 다시 불러옵니다.' : null;
}
