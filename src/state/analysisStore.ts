import type { Comparison } from '../compare/compare';
import type { AnalysisResult } from '../engine/pipeline';
import type * as EngineCompareNamespace from '../compare/engineCompare';
import type * as PipelineNamespace from '../engine/pipeline';
import type { Rule } from '../engine/types';
import type { Genre } from '../engine/types';
import { type Intensity, type Target } from '../prompt/promptBuilder';
import { CommandHistory } from './commands';
import { carryIgnored } from './ignoredCarryOver';

type PipelineModule = typeof PipelineNamespace;
type EngineCompareModule = typeof EngineCompareNamespace;

let pipelineModule: PipelineModule | null = null;
let pipelineLoading: Promise<PipelineModule> | null = null;
let engineCompareModule: EngineCompareModule | null = null;
let engineCompareLoading: Promise<EngineCompareModule> | null = null;

export function loadEngine(): Promise<PipelineModule> {
  if (pipelineModule) return Promise.resolve(pipelineModule);
  pipelineLoading ??= import('../engine/pipeline').then((loaded) => {
    pipelineModule = loaded;
    return loaded;
  });
  return pipelineLoading;
}

export function loadEngineCompare(): Promise<EngineCompareModule> {
  if (engineCompareModule) return Promise.resolve(engineCompareModule);
  engineCompareLoading ??= import('../compare/engineCompare').then((loaded) => {
    engineCompareModule = loaded;
    return loaded;
  });
  return engineCompareLoading;
}

export function preloadEngine(): void {
  if (typeof window === 'undefined') return;
  const start = (): void => {
    void loadEngine();
    void loadEngineCompare();
  };
  if (typeof requestIdleCallback === 'function') {
    requestIdleCallback(start, { timeout: 1000 });
  } else {
    setTimeout(start, 0);
  }
}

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
  private analysisRun = 0;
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
    const run = ++this.analysisRun;
    const textBefore = this.state.text;
    const rules = this.state.customRules;
    const apply = (analyzeFn: PipelineModule['analyze']): void => {
      if (run !== this.analysisRun) return;
      this.history.clear();
      const result = analyzeFn(text, genre, undefined, rules);
      const ignored =
        this.state.ignoredSourceText === text
          ? this.state.ignored
          : carryIgnored(this.state.result, result, this.state.ignored);
      const typedDuringLoad = this.state.text !== text && this.state.text !== textBefore;
      this.set({
        ...(typedDuringLoad ? {} : { text }),
        genre,
        result,
        resultSourceText: text,
        stale: typedDuringLoad,
        ignored,
        ignoredSourceText: ignored.size ? text : null,
        comparison: null,
        restoredDraft: false,
      });
    };
    if (pipelineModule) {
      apply(pipelineModule.analyze);
      return;
    }
    void loadEngine().then((loaded) => apply(loaded.analyze));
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
    const { text, revised, genre, customRules } = this.state;
    const apply = (loaded: EngineCompareModule): void => {
      if (this.state.text !== text || this.state.revised !== revised || this.state.genre !== genre) return;
      this.set({ comparison: loaded.compare(text, revised, genre, customRules) });
    };
    if (engineCompareModule) {
      apply(engineCompareModule);
      return;
    }
    void loadEngineCompare().then(apply);
  }
}
