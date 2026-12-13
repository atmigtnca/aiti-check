import type { AuthUser, FirebaseFacade } from '../firebase/facade';
import { AuthError } from '../firebase/errors';
import { normalizeEmail } from './emailAddress';

export type AuthStatus = 'restoring' | 'signedOut' | 'signedIn';

export interface AuthState {
  readonly status: AuthStatus;
  readonly user: AuthUser | null;
}

type Listener = (state: AuthState) => void;

export class AuthStore {
  private state: AuthState = { status: 'restoring', user: null };
  private listeners = new Set<Listener>();
  private readonly stopListening: () => void;

  constructor(private readonly facade: FirebaseFacade) {
    this.stopListening = facade.onAuthChanged((user) => {
      this.set(user ? { status: 'signedIn', user } : { status: 'signedOut', user: null });
    });
  }

  getState = (): AuthState => this.state;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  async signIn(email: string, password: string): Promise<AuthUser> {
    const user = await this.facade.signIn(email, password);
    this.set({ status: 'signedIn', user });
    return user;
  }

  async signUp(email: string, password: string): Promise<AuthUser> {
    const user = await this.facade.signUp(email, password);
    this.set({ status: 'signedIn', user });
    return user;
  }

  async signOut(): Promise<void> {
    await this.facade.signOut();
    this.set({ status: 'signedOut', user: null });
  }

  async reauthenticate(password: string): Promise<void> {
    const user = this.state.user;
    if (!user?.email) throw new AuthError('auth/user-not-found');
    await this.facade.reauthenticate(user.email, password);
  }

  async updatePassword(password: string): Promise<void> {
    await this.facade.updatePassword(password);
  }

  async deleteAccount(): Promise<void> {
    await this.facade.deleteCurrentUser();
    this.set({ status: 'signedOut', user: null });
  }

  async sendVerificationEmail(): Promise<void> {
    await this.facade.sendEmailVerification();
  }

  async refreshVerification(): Promise<AuthUser> {
    const user = await this.facade.reloadCurrentUser();
    this.set({ status: 'signedIn', user });
    return user;
  }

  async sendPasswordReset(email: string): Promise<void> {
    const address = normalizeEmail(email);
    if (address === '') throw new AuthError('auth/missing-email');
    try {
      await this.facade.sendPasswordReset(address);
    } catch (error) {
      if (!(error instanceof AuthError) || error.code !== 'auth/user-not-found') throw error;
    }
  }

  dispose(): void {
    this.stopListening();
    this.listeners.clear();
  }

  private set(state: AuthState): void {
    this.state = state;
    for (const listener of this.listeners) listener(this.state);
  }
}
