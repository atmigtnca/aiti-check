import type { AnalysisStore } from './analysisStore';

export interface Command {
  execute(): void;
  undo(): void;
}

/** Command: 항목 무시/되살리기를 객체로 만들어 되돌릴 수 있게 한다. */
export class ToggleIgnoreCommand implements Command {
  constructor(
    private readonly store: AnalysisStore,
    private readonly key: string,
  ) {}
  private flip(): void {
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

export class CommandHistory {
  private done: Command[] = [];
  run(command: Command): void {
    this.done.push(command);
    command.execute();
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
