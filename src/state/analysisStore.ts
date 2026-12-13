import { type Comparison, compare } from '../compare/compare';
import { type AnalysisResult, analyze } from '../engine/pipeline';
import type { Rule } from '../engine/types';
import type { Genre } from '../engine/types';
import { type Intensity, type Target } from '../prompt/promptBuilder';
import { CommandHistory } from './commands';
import { carryIgnored } from './ignoredCarryOver';

export interface AnalysisState {
  text: string;
  genre: Genre;
  target: Target;
  intensity: Intensity;
  result: AnalysisResult | null;
  resultSourceText: string | null;
  stale: boolean;
  ignored: ReadonlySet<string>;
  ignoredSourceText: string | null;
  revised: string;
  comparison: Comparison | null;
  customRules: readonly Rule[];
  canUndo: boolean;
  restoredDraft: boolean;
}

type Listener = (state: AnalysisState) => void;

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
      resultSourceText: null,
      stale: false,
      ignored: new Set(),
      ignoredSourceText: null,
      revised: '',
      comparison: null,
      customRules: [],
      canUndo: false,
      restoredDraft: false,
      ...initial,
    };
  }

  getState = (): AnalysisState => this.state;

  subscribe = (listener: Listener): (() => void) => {
    if (typeof listener !== 'function') return () => undefined;
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  private set(patch: Partial<AnalysisState>): void {
    this.state = { ...this.state, ...patch, canUndo: this.history.canUndo() };
    for (const listener of this.listeners) {
      try {
        listener(this.state);
      } catch {
      }
    }
  }

  setText(text: string): void {
    this.set({ text, stale: this.state.result !== null && text !== this.state.resultSourceText, comparison: null });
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
    this.runAnalysis(this.state.text, this.state.genre);
  }

  recheck(text: string, genre: Genre): void {
    this.runAnalysis(text, genre);
  }

  clearAll(): void {
    this.history.clear();
    this.set({
      text: '',
      revised: '',
      result: null,
      resultSourceText: null,
      stale: false,
      ignored: new Set(),
      ignoredSourceText: null,
      comparison: null,
      restoredDraft: false,
    });
  }

  private runAnalysis(text: string, genre: Genre): void {
    this.history.clear();
    const result = analyze(text, genre, undefined, this.state.customRules);
    const ignored =
      this.state.ignoredSourceText === text
        ? this.state.ignored
        : carryIgnored(this.state.result, result, this.state.ignored);
    this.set({
      text,
      genre,
      result,
      resultSourceText: text,
      stale: false,
      ignored,
      ignoredSourceText: ignored.size ? text : null,
      comparison: null,
      restoredDraft: false,
    });
  }

  setRules(rules: readonly Rule[]): void {
    if (this.state.result === null || this.state.customRules.length === 0 && rules.length === 0) {
      this.set({ customRules: rules });
      return;
    }
    this.set({ customRules: rules });
    this.runAnalysis(this.state.text, this.state.genre);
  }

  setIgnored(ignored: ReadonlySet<string>): void {
    this.set({ ignored, ignoredSourceText: ignored.size ? this.state.resultSourceText ?? this.state.text : null });
  }

  setRevised(revised: string): void {
    this.set({ revised, comparison: null });
  }

  compareRevised(): void {
    this.set({
      comparison: compare(this.state.text, this.state.revised, this.state.genre, this.state.customRules),
    });
  }
}
