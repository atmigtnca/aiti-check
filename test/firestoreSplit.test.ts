import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getFirestore: vi.fn(),
  connectFirestoreEmulator: vi.fn(),
  app: {} as object,
}));

vi.mock('firebase/firestore', () => ({
  getFirestore: mocks.getFirestore,
  connectFirestoreEmulator: mocks.connectFirestoreEmulator,
}));

vi.mock('../src/firebase/app', () => ({
  firebaseApp: () => mocks.app,
}));

import { firestoreOf } from '../src/firebase/firestore';
import type { FirebaseSettings } from '../src/firebase/config';

const settings = (useEmulator: boolean): FirebaseSettings => ({
  apiKey: 'key',
  authDomain: 'demo.firebaseapp.com',
  projectId: 'demo-aiti',
  storageBucket: 'demo.appspot.com',
  messagingSenderId: '000000000000',
  appId: 'demo',
  useEmulator,
});

describe('firestoreOf', () => {
  beforeEach(() => {
    mocks.app = {};
    mocks.getFirestore.mockReset();
    mocks.connectFirestoreEmulator.mockReset();
    mocks.getFirestore.mockImplementation(() => ({ database: true }));
  });

  it('같은 앱에 대해서는 파이어스토어 연결을 한 번만 만든다', () => {
    const first = firestoreOf(settings(false));
    const second = firestoreOf(settings(false));
    expect(first).toBe(second);
    expect(mocks.getFirestore).toHaveBeenCalledTimes(1);
  });

  it('에뮬레이터를 쓰면 파이어스토어도 에뮬레이터에 붙인다', () => {
    firestoreOf(settings(true));
    expect(mocks.connectFirestoreEmulator).toHaveBeenCalledWith({ database: true }, '127.0.0.1', 18080);
  });

  it('실서비스 설정에서는 에뮬레이터에 붙이지 않는다', () => {
    firestoreOf(settings(false));
    expect(mocks.connectFirestoreEmulator).not.toHaveBeenCalled();
  });
});
