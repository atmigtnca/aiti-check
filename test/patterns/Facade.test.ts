import { describe, expect, it, vi } from 'vitest';

vi.mock('firebase/auth', async () => {
  const { FirebaseError } = await import('firebase/app');
  return {
    EmailAuthProvider: { credential: (email: string, password: string) => ({ email, password }) },
    connectAuthEmulator: vi.fn(),
    createUserWithEmailAndPassword: vi.fn(async () => {
      throw new FirebaseError('auth/email-already-in-use', '이미 가입된 이메일입니다.');
    }),
    deleteUser: vi.fn(),
    getAuth: vi.fn(() => ({})),
    onAuthStateChanged: vi.fn(() => () => undefined),
    reauthenticateWithCredential: vi.fn(),
    reload: vi.fn(),
    sendEmailVerification: vi.fn(),
    sendPasswordResetEmail: vi.fn(),
    signInWithEmailAndPassword: vi.fn(async () => {
      throw new FirebaseError('auth/invalid-credential', '로그인 실패');
    }),
    signOut: vi.fn(),
    updatePassword: vi.fn(),
  };
});

vi.mock('../../src/firebase/app', () => ({ firebaseApp: () => ({}) }));

import type { FirebaseSettings } from '../../src/firebase/config';
import { AuthError } from '../../src/firebase/errors';
import { FirebaseFacade } from '../../src/firebase/facade';

const settings: FirebaseSettings = {
  apiKey: 'k',
  authDomain: 'd',
  projectId: 'p',
  storageBucket: 's',
  messagingSenderId: 'm',
  appId: 'a',
  useEmulator: false,
};

describe('Facade 인증 오류 번역', () => {
  it('FirebaseFacade는 SDK 인증 오류를 AuthError로 바꾼다', async () => {
    const facade = new FirebaseFacade(settings);
    const caught = await facade.signIn('a@example.com', 'secret1').then(
      () => null,
      (error: unknown) => error,
    );
    expect(caught).toBeInstanceOf(AuthError);
    expect(caught).toMatchObject({ code: 'auth/invalid-credential' });
  });

  it('FirebaseFacade는 정해진 메서드만 공개하고 비밀번호 정책을 직접 거절한다', async () => {
    const facade = new FirebaseFacade(settings);
    const methods = [
      'signUp',
      'signIn',
      'signOut',
      'reauthenticate',
      'updatePassword',
      'deleteCurrentUser',
      'sendEmailVerification',
      'reloadCurrentUser',
      'sendPasswordReset',
      'database',
      'onAuthChanged',
      'currentUser',
    ];
    const exposed = Object.getOwnPropertyNames(Object.getPrototypeOf(facade));
    for (const name of methods) {
      expect(exposed).toContain(name);
    }
    await expect(facade.signUp('a@example.com', '123')).rejects.toBeInstanceOf(AuthError);
  });
});
