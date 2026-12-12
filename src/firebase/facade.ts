import { FirebaseError, getApps, initializeApp } from 'firebase/app';
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
  type User,
  type UserCredential,
} from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';
import { EMULATOR, loadFirebaseSettings, type FirebaseSettings } from './config';
import { AuthError } from './errors';

export interface AuthUser {
  readonly uid: string;
  readonly email: string | null;
}

const MIN_PASSWORD_LENGTH = 6;

function toAuthUser(user: User | null): AuthUser | null {
  return user ? { uid: user.uid, email: user.email } : null;
}

/** Auth·Firestore 호출을 한곳에 모은다. 화면과 상태 코드는 이 클래스만 쓴다. */
export class FirebaseFacade {
  private readonly auth: Auth;
  private readonly firestore: Firestore;

  constructor(settings: FirebaseSettings = loadFirebaseSettings()) {
    const app =
      getApps()[0] ??
      initializeApp({
        apiKey: settings.apiKey,
        authDomain: settings.authDomain,
        projectId: settings.projectId,
        storageBucket: settings.storageBucket,
        messagingSenderId: settings.messagingSenderId,
        appId: settings.appId,
      });
    this.auth = getAuth(app);
    this.firestore = getFirestore(app);
    if (settings.useEmulator) {
      connectAuthEmulator(this.auth, `http://${EMULATOR.authHost}:${EMULATOR.authPort}`, {
        disableWarnings: true,
      });
      connectFirestoreEmulator(this.firestore, EMULATOR.firestoreHost, EMULATOR.firestorePort);
    }
  }

  async signUp(email: string, password: string): Promise<AuthUser> {
    if (password.length < MIN_PASSWORD_LENGTH) throw new AuthError('auth/weak-password');
    return this.call(() => createUserWithEmailAndPassword(this.auth, email, password));
  }

  signIn(email: string, password: string): Promise<AuthUser> {
    return this.call(() => signInWithEmailAndPassword(this.auth, email, password));
  }

  async signOut(): Promise<void> {
    try {
      await signOut(this.auth);
    } catch (error) {
      throw this.translate(error);
    }
  }

  /** 저장소 구현이 쓰는 Firestore 인스턴스. SDK 사용은 이 디렉터리 안에만 둔다. */
  get database(): Firestore {
    return this.firestore;
  }

  onAuthChanged(callback: (user: AuthUser | null) => void): () => void {
    return onAuthStateChanged(this.auth, (user) => callback(toAuthUser(user)));
  }

  currentUser(): AuthUser | null {
    return toAuthUser(this.auth.currentUser);
  }

  private async call(action: () => Promise<UserCredential>): Promise<AuthUser> {
    let credential: UserCredential;
    try {
      credential = await action();
    } catch (error) {
      throw this.translate(error);
    }
    const user = toAuthUser(credential.user);
    if (!user) throw new AuthError('auth/user-not-found');
    return user;
  }

  private translate(error: unknown): unknown {
    return error instanceof FirebaseError ? new AuthError(error.code) : error;
  }
}
