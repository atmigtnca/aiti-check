import { describe, expect, it } from 'vitest';
import { LoadableResource } from '../src/history/loadable';

describe('불러오기 오류 상태의 안전장치', () => {
  it('오류 문구 변환이 던지면 일반 문구로 오류 상태가 된다', async () => {
    const resource = new LoadableResource<string>(
      () => Promise.reject(new Error('x')),
      () => {
        throw new Error('변환 실패');
      },
    );
    await expect(resource.load()).resolves.toBeUndefined();
    expect(resource.getState()).toEqual({
      status: 'error',
      message: '불러오지 못했습니다. 잠시 후 다시 시도해 주세요.',
      code: 'unknown',
    });
  });

  it('오류 문구 변환이 문자열이 아닌 값을 돌려주면 일반 문구로 바꾼다', async () => {
    const resource = new LoadableResource<string>(
      () => Promise.reject(new Error('x')),
      () => 42 as unknown as string,
    );
    await resource.load();
    const state = resource.getState();
    expect(state).toEqual({
      status: 'error',
      message: '불러오지 못했습니다. 잠시 후 다시 시도해 주세요.',
      code: 'unknown',
    });
  });

  it('오류 객체의 코드 읽기가 던지면 코드를 모른다고 적는다', async () => {
    const broken = {};
    Object.defineProperty(broken, 'code', {
      get() {
        throw new Error('코드 읽기 실패');
      },
    });
    const resource = new LoadableResource<string>(
      () => Promise.reject(broken),
      () => '오류 문구',
    );
    await expect(resource.load()).resolves.toBeUndefined();
    expect(resource.getState()).toEqual({ status: 'error', message: '오류 문구', code: 'unknown' });
  });

  it('값 바꾸기가 던지면 지금 값을 그대로 둔다', async () => {
    const resource = new LoadableResource<string[]>(() => Promise.resolve(['a']), () => '오류');
    await resource.load();
    expect(() =>
      resource.change(() => {
        throw new Error('바꾸기 실패');
      }),
    ).not.toThrow();
    expect(resource.getState()).toEqual({ status: 'ready', value: ['a'] });
  });

  it('함수가 아닌 값 바꾸기와 구독을 받아도 지금 상태를 그대로 둔다', async () => {
    const resource = new LoadableResource<string[]>(() => Promise.resolve(['a']), () => '오류');
    await resource.load();
    expect(() => resource.change(null as unknown as (value: string[]) => string[])).not.toThrow();
    const unsubscribe = resource.subscribe(null as unknown as () => void);
    expect(() => unsubscribe()).not.toThrow();
    expect(resource.getState()).toEqual({ status: 'ready', value: ['a'] });
  });
});
