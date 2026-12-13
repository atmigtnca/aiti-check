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
    expect(resource.getState()).toEqual({ status: 'error', message: '권한이 없습니다.', code: 'unknown' });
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

  it('불러온 값을 목록에서 지우면 구독자에게 새 값으로 알린다', async () => {
    const resource = new LoadableResource(() => Promise.resolve(['a', 'b']), () => '오류');
    await resource.load();
    let calls = 0;
    resource.subscribe(() => calls++);
    resource.change((items) => items.filter((item) => item !== 'a'));
    expect(resource.getState()).toEqual({ status: 'ready', value: ['b'] });
    expect(calls).toBe(1);
  });

  it('구독자 하나가 예외를 던져도 다른 구독자와 결과를 지키고 성공을 오류로 덮지 않는다', async () => {
    const resource = new LoadableResource(() => Promise.resolve(['기록-1']), () => '오류');
    const seen: string[] = [];
    resource.subscribe(() => {
      throw new Error('구독자 오류');
    });
    resource.subscribe(() => seen.push(resource.getState().status));
    await resource.load();
    expect(resource.getState()).toEqual({ status: 'ready', value: ['기록-1'] });
    expect(seen).toEqual(['loading', 'ready']);
    expect(() => resource.change((items) => items)).not.toThrow();
  });

  it('아직 불러오지 못했거나 오류인 상태에서는 값을 바꾸지 않는다', async () => {
    const resource = new LoadableResource<string>(() => Promise.reject(new Error('x')), () => '오류');
    resource.change((value: string) => value.toUpperCase());
    expect(resource.getState()).toEqual({ status: 'loading' });
    await resource.load();
    resource.change((value: string) => value.toUpperCase());
    expect(resource.getState()).toEqual({ status: 'error', message: '오류', code: 'unknown' });
  });
});
