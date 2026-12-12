import type { AuthUser, FirebaseFacade } from '../firebase/facade';

export type AuthStatus = 'restoring' | 'signedOut' | 'signedIn';

export interface AuthState {
  readonly status: AuthStatus;
  readonly user: AuthUser | null;
}

type Listener = (state: AuthState) => void;

/** Observer: 로그인 상태를 화면 여러 곳(상단 바, 보호 화면)이 구독한다. */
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

  dispose(): void {
    this.stopListening();
    this.listeners.clear();
  }

  private set(state: AuthState): void {
    this.state = state;
    for (const listener of this.listeners) listener(this.state);
  }
}
