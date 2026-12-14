const FALLBACK_MESSAGE = '불러오지 못했습니다. 잠시 후 다시 시도해 주세요.';

export type LoadState<T> =
  | { status: 'loading' }
  | { status: 'ready'; value: T }
  | { status: 'error'; message: string; code: string };

export class LoadableResource<T> {
  private state: LoadState<T> = { status: 'loading' };
  private readonly listeners = new Set<() => void>();
  private runId = 0;

  constructor(
    private readonly read: () => Promise<T>,
    private readonly toMessage: (error: unknown) => string,
  ) {}

  getState = (): LoadState<T> => this.state;

  subscribe = (listener: () => void): (() => void) => {
    if (typeof listener !== 'function') return () => undefined;
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  load = async (): Promise<void> => {
    const run = ++this.runId;
    this.emit({ status: 'loading' });
    try {
      const value = await this.read();
      if (run === this.runId) this.emit({ status: 'ready', value });
    } catch (error) {
      if (run === this.runId) this.emit({ status: 'error', message: messageOf(this.toMessage, error), code: codeOf(error) });
    }
  };

  change = (mutate: (value: T) => T): void => {
    if (this.state.status !== 'ready' || typeof mutate !== 'function') return;
    let value: T;
    try {
      value = mutate(this.state.value);
    } catch {
      return;
    }
    this.emit({ status: 'ready', value });
  };

  private emit(next: LoadState<T>): void {
    this.state = next;
    for (const listener of [...this.listeners]) {
      try {
        listener();
      } catch {
      }
    }
  }
}

function messageOf(toMessage: (error: unknown) => string, error: unknown): string {
  try {
    const message = toMessage(error);
    return typeof message === 'string' && message.length > 0 ? message : FALLBACK_MESSAGE;
  } catch {
    return FALLBACK_MESSAGE;
  }
}

function codeOf(error: unknown): string {
  try {
    const code = (error as { code?: unknown } | null)?.code;
    return typeof code === 'string' ? code : 'unknown';
  } catch {
    return 'unknown';
  }
}
