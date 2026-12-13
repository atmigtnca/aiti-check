import { describe, expect, it } from 'vitest';
import { CheckStoreError } from '../src/firebase/errors';
import { failureAction } from '../src/ui/LoadFailure';
import { LoadableResource } from '../src/history/loadable';

describe('오류 원인에 맞는 다음 행동', () => {
  it('권한이 없으면 다시 시도 대신 다른 계정으로 로그인하게 한다', () => {
    expect(failureAction('permission-denied')).toEqual({
      kind: 'link',
      label: '다른 계정으로 로그인',
      to: '/login',
    });
  });

  it('세션이 끊겼으면 로그인으로 보낸다', () => {
    expect(failureAction('unauthenticated')).toEqual({ kind: 'link', label: '로그인', to: '/login' });
  });

  it('지운 기록이면 내 기록으로 돌려보낸다', () => {
    expect(failureAction('not-found')).toEqual({ kind: 'link', label: '내 기록으로', to: '/me' });
  });

  it('네트워크처럼 다시 해 볼 만한 오류는 다시 시도를 남긴다', () => {
    expect(failureAction('unavailable')).toEqual({ kind: 'retry' });
    expect(failureAction('unknown')).toEqual({ kind: 'retry' });
  });

  it('불러오기 오류가 저장소 코드를 그대로 실어 보낸다', async () => {
    const resource = new LoadableResource<string>(
      () => Promise.reject(new CheckStoreError('permission-denied')),
      (error) => (error instanceof CheckStoreError ? error.message : '알 수 없는 오류'),
    );
    await resource.load();
    expect(resource.getState()).toEqual({
      status: 'error',
      message: '이 기록에 접근할 권한이 없습니다.',
      code: 'permission-denied',
    });
  });
});
