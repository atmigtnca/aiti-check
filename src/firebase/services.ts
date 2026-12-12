import { FirebaseError, getApps, initializeApp } from 'firebase/app';
import {
  EmailAuthProvider,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  type Auth,
  type User,
  type UserCredential,
} from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';
import { EMULATOR, type FirebaseSettings } from './config';
import { AuthError } from './errors';

export interface AuthUser {
  readonly uid: string;
  readonly email: string | null;
  readonly emailVerified: boolean;
  readonly createdAt: number | null;
}

function toAuthUser(user: User | null): AuthUser | null {
  if (!user) return null;
  const created = user.metadata.creationTime ? Date.parse(user.metadata.creationTime) : Number.NaN;
  return {
    uid: user.uid,
    email: user.email,
    emailVerified: user.emailVerified,
    createdAt: Number.isNaN(created) ? null : created,
  };
}

function translate(error: unknown): unknown {
  return error instanceof FirebaseError ? new AuthError(error.code) : error;
}

export class FirebaseServices {
  readonly auth: Auth;
  readonly firestore: Firestore;

  constructor(settings: FirebaseSettings) {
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

  signUp(email: string, password: string): Promise<AuthUser> {
    return this.call(() => createUserWithEmailAndPassword(this.auth, email, password));
  }

  signIn(email: string, password: string): Promise<AuthUser> {
    return this.call(() => signInWithEmailAndPassword(this.auth, email, password));
  }

  async signOut(): Promise<void> {
    try {
      await signOut(this.auth);
    } catch (error) {
      throw translate(error);
    }
  }

  async reauthenticate(email: string, password: string): Promise<void> {
    const user = this.auth.currentUser;
    if (!user) throw new AuthError('auth/user-not-found');
    try {
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(email, password));
    } catch (error) {
      throw translate(error);
    }
  }

  async updatePassword(password: string): Promise<void> {
    const user = this.auth.currentUser;
    if (!user) throw new AuthError('auth/user-not-found');
    try {
      await updatePassword(user, password);
    } catch (error) {
      throw translate(error);
    }
  }

  async deleteCurrentUser(): Promise<void> {
    const user = this.auth.currentUser;
    if (!user) throw new AuthError('auth/user-not-found');
    try {
      await deleteUser(user);
    } catch (error) {
      throw translate(error);
    }
  }

  async sendEmailVerification(): Promise<void> {
    const user = this.auth.currentUser;
    if (!user) throw new AuthError('auth/user-not-found');
    try {
      await sendEmailVerification(user);
    } catch (error) {
      throw translate(error);
    }
  }

  async reloadCurrentUser(): Promise<AuthUser> {
    const user = this.auth.currentUser;
    if (!user) throw new AuthError('auth/user-not-found');
    try {
      await reload(user);
    } catch (error) {
      throw translate(error);
    }
    const refreshed = toAuthUser(user);
    if (!refreshed) throw new AuthError('auth/user-not-found');
    return refreshed;
  }

  async sendPasswordReset(email: string): Promise<void> {
    try {
      await sendPasswordResetEmail(this.auth, email);
    } catch (error) {
      throw translate(error);
    }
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
      throw translate(error);
    }
    const user = toAuthUser(credential.user);
    if (!user) throw new AuthError('auth/user-not-found');
    return user;
  }
}
