import { describe, expect, it } from 'vitest';
import { LoadableResource } from '../src/history/loadable';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((ok, no) => {
    resolve = ok;
    reject = no;
  });
  return { promise, resolve, reject };
}

describe('다시 시도할 수 있는 불러오기', () => {
  it('권한 오류를 문구로 바꾸고, 다시 시도해 성공하면 결과를 보여 준다', async () => {
    const answers: Array<() => Promise<string[]>> = [
      () => Promise.reject(new Error('permission-denied')),
      () => Promise.resolve(['기록-1']),
    ];
    const resource = new LoadableResource(
      () => answers.shift()!(),
      (error) => (error instanceof Error && error.message === 'permission-denied' ? '권한이 없습니다.' : '알 수 없는 오류'),
    );
    const seen: string[] = [];
    resource.subscribe(() => seen.push(resource.getState().status));
    await resource.load();
    expect(resource.getState()).toEqual({ status: 'error', message: '권한이 없습니다.' });
    await resource.load();
    expect(resource.getState()).toEqual({ status: 'ready', value: ['기록-1'] });
    expect(seen).toEqual(['loading', 'error', 'loading', 'ready']);
  });

  it('늦게 도착한 이전 요청은 새 요청의 결과를 덮지 않는다', async () => {
    const first = deferred<string>();
    const second = deferred<string>();
    const answers = [first.promise, second.promise];
    const resource = new LoadableResource(
      () => answers.shift()!,
      () => '오류',
    );
    const firstRun = resource.load();
    const secondRun = resource.load();
    second.resolve('새 결과');
    await secondRun;
    first.resolve('낡은 결과');
    await firstRun;
    expect(resource.getState()).toEqual({ status: 'ready', value: '새 결과' });
  });

  it('구독을 끊으면 더 알리지 않는다', async () => {
    const resource = new LoadableResource(() => Promise.resolve(1), () => '오류');
    let calls = 0;
    const off = resource.subscribe(() => calls++);
    off();
    await resource.load();
    expect(calls).toBe(0);
  });
});
