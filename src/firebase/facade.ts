import type { Firestore } from 'firebase/firestore';
import { settingsFromEnvironment, type FirebaseSettings } from './config';
import { AuthError } from './errors';
import { MIN_PASSWORD_LENGTH, passwordLengthOf } from './passwordPolicy';
import type { AuthUser, FirebaseServices } from './services';

export type { AuthUser } from './services';

function runAfterIdle(task: () => void): () => void {
  if (typeof requestIdleCallback === 'function') {
    const id = requestIdleCallback(task, { timeout: 1000 });
    return () => cancelIdleCallback(id);
  }
  const id = setTimeout(task, 0);
  return () => clearTimeout(id);
}

export class FirebaseFacade {
  private instance: Promise<FirebaseServices> | null = null;
  private databaseInstance: Promise<Firestore> | null = null;
  private readonly settings: FirebaseSettings;

  constructor(settings: FirebaseSettings = settingsFromEnvironment()) {
    this.settings = settings;
  }

  async signUp(email: string, password: string): Promise<AuthUser> {
    if (passwordLengthOf(password) < MIN_PASSWORD_LENGTH) throw new AuthError('auth/weak-password');
    return (await this.services()).signUp(email, password);
  }

  async signIn(email: string, password: string): Promise<AuthUser> {
    return (await this.services()).signIn(email, password);
  }

  async signOut(): Promise<void> {
    await (await this.services()).signOut();
  }

  async reauthenticate(email: string, password: string): Promise<void> {
    await (await this.services()).reauthenticate(email, password);
  }

  async updatePassword(password: string): Promise<void> {
    if (passwordLengthOf(password) < MIN_PASSWORD_LENGTH) throw new AuthError('auth/weak-password');
    await (await this.services()).updatePassword(password);
  }

  async deleteCurrentUser(): Promise<void> {
    await (await this.services()).deleteCurrentUser();
  }

  async sendEmailVerification(): Promise<void> {
    await (await this.services()).sendEmailVerification();
  }

  async reloadCurrentUser(): Promise<AuthUser> {
    return (await this.services()).reloadCurrentUser();
  }

  async sendPasswordReset(email: string): Promise<void> {
    await (await this.services()).sendPasswordReset(email);
  }

  async database(): Promise<Firestore> {
    this.databaseInstance ??= import('./firestore')
      .then((module) => module.firestoreOf(this.settings))
      .catch((error: unknown) => {
        this.databaseInstance = null;
        throw error;
      });
    return this.databaseInstance;
  }

  onAuthChanged(callback: (user: AuthUser | null) => void): () => void {
    let active = true;
    let stop: (() => void) | null = null;
    const listener = typeof callback === 'function' ? callback : () => undefined;
    const notify = (user: AuthUser | null): void => {
      if (!active) return;
      try {
        listener(user);
      } catch {
      }
    };
    const cancelScheduled = runAfterIdle(() => {
      void this.services()
        .then((services) => {
          if (!active) return;
          const unsubscribe = services.onAuthChanged(notify);
          stop = typeof unsubscribe === 'function' ? unsubscribe : null;
        })
        .catch(() => {
          notify(null);
        });
    });
    return () => {
      active = false;
      cancelScheduled();
      try {
        stop?.();
      } catch {
      }
      stop = null;
    };
  }

  async currentUser(): Promise<AuthUser | null> {
    return (await this.services()).currentUser();
  }

  private async services(): Promise<FirebaseServices> {
    this.instance ??= import('./services')
      .then((module) => new module.FirebaseServices(this.settings))
      .catch((error: unknown) => {
        this.instance = null;
        throw error;
      });
    return this.instance;
  }
}
