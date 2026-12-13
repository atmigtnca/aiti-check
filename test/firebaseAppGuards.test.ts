import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  apps: [] as unknown[],
  initializeArgs: [] as unknown[],
}));

vi.mock('firebase/app', () => ({
  getApps: () => mocks.apps,
  initializeApp: (options: unknown) => {
    mocks.initializeArgs.push(options);
    return { app: true };
  },
}));

import { firebaseApp } from '../src/firebase/app';
import type { FirebaseSettings } from '../src/firebase/config';

const settings: FirebaseSettings = {
  apiKey: 'key',
  authDomain: 'demo.firebaseapp.com',
  projectId: 'demo-aiti',
  storageBucket: 'demo.appspot.com',
  messagingSenderId: '000000000000',
  appId: 'demo-app',
  useEmulator: false,
};

describe('앱 초기화의 깨진 설정', () => {
  beforeEach(() => {
    mocks.apps = [];
    mocks.initializeArgs = [];
  });

  it('설정이 없으면 빈 설정으로 초기화한다', () => {
    for (const broken of [null, undefined, 7, '설정']) {
      mocks.initializeArgs = [];
      expect(firebaseApp(broken as never)).toEqual({ app: true });
      expect(mocks.initializeArgs).toEqual([
        { apiKey: '', authDomain: '', projectId: '', storageBucket: '', messagingSenderId: '', appId: '' },
      ]);
    }
  });

  it('문자열이 아닌 필드는 빈 글자로 넘긴다', () => {
    const broken = { ...settings, apiKey: 7, authDomain: null, projectId: {}, appId: undefined };
    firebaseApp(broken as never);
    expect(mocks.initializeArgs).toEqual([
      { apiKey: '', authDomain: '', projectId: '', storageBucket: 'demo.appspot.com', messagingSenderId: '000000000000', appId: '' },
    ]);
  });

  it('필드를 읽을 때 던지는 설정은 빈 글자로 넘긴다', () => {
    const evil = { ...settings } as FirebaseSettings;
    Object.defineProperty(evil, 'apiKey', {
      get() {
        throw new Error('읽기 실패');
      },
    });
    expect(firebaseApp(evil)).toEqual({ app: true });
    expect(mocks.initializeArgs[0]).toMatchObject({ apiKey: '', projectId: 'demo-aiti' });
  });

  it('이미 만든 앱이 있으면 설정을 읽지 않고 그 앱을 준다', () => {
    const existing = { app: 'existing' };
    mocks.apps = [existing];
    expect(firebaseApp(settings)).toBe(existing);
    expect(mocks.initializeArgs).toEqual([]);
    expect(firebaseApp(null as never)).toBe(existing);
  });

  it('정상 설정은 그대로 넘긴다', () => {
    expect(firebaseApp(settings)).toEqual({ app: true });
    expect(mocks.initializeArgs).toEqual([
      {
        apiKey: 'key',
        authDomain: 'demo.firebaseapp.com',
        projectId: 'demo-aiti',
        storageBucket: 'demo.appspot.com',
        messagingSenderId: '000000000000',
        appId: 'demo-app',
      },
    ]);
  });
});
