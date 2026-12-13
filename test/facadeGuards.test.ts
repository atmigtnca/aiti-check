import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  constructCount: 0,
  failConstructs: 0,
  firestoreCount: 0,
  failFirestore: 0,
  registerCount: 0,
  authCallback: null as ((user: unknown) => void) | null,
  unsubscribeImpl: null as (() => void) | null,
  registerImpl: null as ((cb: (user: unknown) => void) => unknown) | null,
}));

vi.mock('../src/firebase/services', () => ({
  FirebaseServices: class {
    constructor() {
      mocks.constructCount += 1;
      if (mocks.constructCount <= mocks.failConstructs) throw new Error('연결 실패');
    }
    async currentUser() {
      return { uid: 'u1', email: 'a@b.c', emailVerified: true, createdAt: 1 };
    }
    onAuthChanged(cb: (user: unknown) => void) {
      mocks.registerCount += 1;
      if (mocks.registerImpl) return mocks.registerImpl(cb);
      mocks.authCallback = cb;
      return mocks.unsubscribeImpl ?? (() => undefined);
    }
  },
}));

vi.mock('../src/firebase/firestore', () => ({
  firestoreOf: () => {
    mocks.firestoreCount += 1;
    if (mocks.firestoreCount <= mocks.failFirestore) throw new Error('스토어 실패');
    return { db: true };
  },
}));

import { FirebaseFacade } from '../src/firebase/facade';
import type { FirebaseSettings } from '../src/firebase/config';

const settings: FirebaseSettings = {
  apiKey: 'k',
  authDomain: 'd',
  projectId: 'p',
  storageBucket: 's',
  messagingSenderId: 'm',
  appId: 'a',
  useEmulator: false,
};

describe('연결 실패의 재시도', () => {
  beforeEach(() => {
    mocks.constructCount = 0;
    mocks.failConstructs = 0;
    mocks.firestoreCount = 0;
    mocks.failFirestore = 0;
    mocks.registerCount = 0;
    mocks.authCallback = null;
    mocks.unsubscribeImpl = null;
    mocks.registerImpl = null;
  });

  it('인증 연결이 처음에 실패하면 다음 호출에서 다시 만든다', async () => {
    mocks.failConstructs = 1;
    const facade = new FirebaseFacade(settings);
    await expect(facade.currentUser()).rejects.toThrow('연결 실패');
    await expect(facade.currentUser()).resolves.toEqual({ uid: 'u1', email: 'a@b.c', emailVerified: true, createdAt: 1 });
    expect(mocks.constructCount).toBe(2);
  });

  it('스토어 연결이 처음에 실패하면 다음 호출에서 다시 만든다', async () => {
    mocks.failFirestore = 1;
    const facade = new FirebaseFacade(settings);
    await expect(facade.database()).rejects.toThrow('스토어 실패');
    await expect(facade.database()).resolves.toEqual({ db: true });
    expect(mocks.firestoreCount).toBe(2);
  });

  it('연결이 되면 같은 연결을 다시 쓴다', async () => {
    const facade = new FirebaseFacade(settings);
    await facade.currentUser();
    await facade.currentUser();
    expect(mocks.constructCount).toBe(1);
  });
});

describe('인증 통지 구독의 격리', () => {
  beforeEach(() => {
    mocks.constructCount = 0;
    mocks.failConstructs = 0;
    mocks.firestoreCount = 0;
    mocks.failFirestore = 0;
    mocks.registerCount = 0;
    mocks.authCallback = null;
    mocks.unsubscribeImpl = null;
    mocks.registerImpl = null;
  });

  it('한가한 콜백 전에는 인증 묶음을 부르지 않고 해지하면 취소한다', async () => {
    const idle: { task: ((deadline: { didTimeout: boolean; timeRemaining: () => number }) => void) | null } = { task: null };
    vi.stubGlobal('requestIdleCallback', (callback: typeof idle.task) => {
      idle.task = callback;
      return 1;
    });
    vi.stubGlobal('cancelIdleCallback', () => {
      idle.task = null;
    });
    try {
      const facade = new FirebaseFacade(settings);
      const unsubscribe = facade.onAuthChanged(() => undefined);
      expect(mocks.registerCount).toBe(0);
      idle.task?.({ didTimeout: false, timeRemaining: () => 0 });
      await vi.waitFor(() => expect(mocks.registerCount).toBe(1));
      unsubscribe();
      const second = new FirebaseFacade(settings);
      const stopSecond = second.onAuthChanged(() => undefined);
      stopSecond();
      expect(idle.task).toBeNull();
      expect(mocks.registerCount).toBe(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('통지를 받는 쪽이 던져도 보내는 쪽으로 번지지 않는다', async () => {
    const facade = new FirebaseFacade(settings);
    facade.onAuthChanged(() => {
      throw new Error('통지 소비 실패');
    });
    await vi.waitFor(() => expect(mocks.registerCount).toBe(1));
    expect(() => mocks.authCallback?.({ uid: 'x' })).not.toThrow();
  });

  it('등록이 실패해 빈 통지를 줄 때도 받는 쪽 예외가 번지지 않는다', async () => {
    mocks.registerImpl = () => {
      throw new Error('등록 실패');
    };
    const facade = new FirebaseFacade(settings);
    const seen: string[] = [];
    facade.onAuthChanged((user) => {
      seen.push(user === null ? 'null' : 'user');
      throw new Error('빈 통지 소비 실패');
    });
    await vi.waitFor(() => expect(mocks.registerCount).toBe(1));
    await vi.waitFor(() => expect(seen).toEqual(['null']));
  });

  it('함수가 아닌 통지를 등록해도 예외 없이 해지할 수 있다', async () => {
    const facade = new FirebaseFacade(settings);
    const unsubscribe = facade.onAuthChanged(null as never);
    await vi.waitFor(() => expect(mocks.registerCount).toBe(1));
    expect(() => mocks.authCallback?.({ uid: 'y' })).not.toThrow();
    expect(() => unsubscribe()).not.toThrow();
  });

  it('해지가 던져도 해지하는 쪽으로 번지지 않고 두 번 불러도 조용하다', async () => {
    mocks.unsubscribeImpl = () => {
      throw new Error('해지 실패');
    };
    const facade = new FirebaseFacade(settings);
    const unsubscribe = facade.onAuthChanged(() => undefined);
    await vi.waitFor(() => expect(mocks.registerCount).toBe(1));
    expect(() => unsubscribe()).not.toThrow();
    expect(() => unsubscribe()).not.toThrow();
  });

  it('해지한 뒤에는 통지를 받지 않는다', async () => {
    const facade = new FirebaseFacade(settings);
    const seen: string[] = [];
    const unsubscribe = facade.onAuthChanged((user) => {
      seen.push(user === null ? 'null' : 'user');
    });
    await vi.waitFor(() => expect(mocks.registerCount).toBe(1));
    unsubscribe();
    mocks.authCallback?.({ uid: 'x' });
    expect(seen).toEqual([]);
  });

  it('정상 통지는 그대로 전달한다', async () => {
    const facade = new FirebaseFacade(settings);
    const seen: string[] = [];
    facade.onAuthChanged((user) => {
      seen.push(user === null ? 'null' : user.uid);
    });
    await vi.waitFor(() => expect(mocks.registerCount).toBe(1));
    mocks.authCallback?.({ uid: 'x' });
    mocks.authCallback?.(null);
    expect(seen).toEqual(['x', 'null']);
  });
});
