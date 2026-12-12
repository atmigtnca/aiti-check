import { type Comparison, compare } from '../compare/compare';
import { type AnalysisResult, analyze } from '../engine/pipeline';
import type { Genre } from '../engine/types';
import { type Intensity, type Target } from '../prompt/promptBuilder';
import { CommandHistory } from './commands';

export interface AnalysisState {
  text: string;
  genre: Genre;
  target: Target;
  intensity: Intensity;
  result: AnalysisResult | null;
  ignored: ReadonlySet<string>;
  revised: string;
  comparison: Comparison | null;
  canUndo: boolean;
}

type Listener = (state: AnalysisState) => void;

/** Observer: 상태가 바뀌면 구독자(형광펜·점수·프롬프트 미리보기)에게 알린다. React는 구독만 한다. */
export class AnalysisStore {
  private state: AnalysisState;
  private listeners = new Set<Listener>();
  readonly history = new CommandHistory();

  constructor(initial: Partial<AnalysisState> = {}) {
    this.state = {
      text: '',
      genre: '일반',
      target: 'ChatGPT',
      intensity: '보통',
      result: null,
      ignored: new Set(),
      revised: '',
      comparison: null,
      canUndo: false,
      ...initial,
    };
  }

  getState = (): AnalysisState => this.state;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  private set(patch: Partial<AnalysisState>): void {
    this.state = { ...this.state, ...patch, canUndo: this.history.canUndo() };
    for (const l of this.listeners) l(this.state);
  }

  setText(text: string): void {
    this.set({ text });
  }

  setGenre(genre: Genre): void {
    this.set({ genre });
    if (this.state.result) this.check();
  }

  setTarget(target: Target): void {
    this.set({ target });
  }

  setIntensity(intensity: Intensity): void {
    this.set({ intensity });
  }

  check(): void {
    this.history.clear();
    this.set({ result: analyze(this.state.text, this.state.genre), ignored: new Set(), comparison: null });
  }

  setIgnored(ignored: ReadonlySet<string>): void {
    this.set({ ignored });
  }

  setRevised(revised: string): void {
    this.set({ revised });
  }

  compareRevised(): void {
    this.set({ comparison: compare(this.state.text, this.state.revised, this.state.genre) });
  }
}
