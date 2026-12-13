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
      if (run === this.runId) this.emit({ status: 'error', message: this.toMessage(error), code: codeOf(error) });
    }
  };

  change = (mutate: (value: T) => T): void => {
    if (this.state.status !== 'ready') return;
    this.emit({ status: 'ready', value: mutate(this.state.value) });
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

function codeOf(error: unknown): string {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' ? code : 'unknown';
}
