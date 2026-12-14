import type { AnalysisStore } from './analysisStore';

export interface Command {
  execute(): void;
  undo(): void;
}

export class ToggleIgnoreCommand implements Command {
  constructor(
    private readonly store: AnalysisStore,
    private readonly key: string,
  ) {}
  private flip(): void {
    if (typeof this.key !== 'string' || this.key === '') return;
    const next = new Set(this.store.getState().ignored);
    if (next.has(this.key)) next.delete(this.key);
    else next.add(this.key);
    this.store.setIgnored(next);
  }
  execute(): void {
    this.flip();
  }
  undo(): void {
    this.flip();
  }
}

export class RestoreAllIgnoresCommand implements Command {
  private readonly before: ReadonlySet<string>;

  constructor(private readonly store: AnalysisStore) {
    this.before = new Set(store.getState().ignored);
  }

  execute(): void {
    this.store.setIgnored(new Set());
  }

  undo(): void {
    this.store.setIgnored(this.before);
  }
}

export class CommandHistory {
  private done: Command[] = [];
  run(command: Command): void {
    this.done.push(command);
    try {
      command.execute();
    } catch (error) {
      this.done.pop();
      throw error;
    }
  }
  undo(): void {
    this.done.pop()?.undo();
  }
  canUndo(): boolean {
    return this.done.length > 0;
  }
  clear(): void {
    this.done = [];
  }
}
