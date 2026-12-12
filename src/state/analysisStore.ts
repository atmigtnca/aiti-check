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
  /** 결과를 만든 원문. 지금 원문과 다르면 결과는 낡았다. */
  analyzedText: string | null;
  stale: boolean;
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
      analyzedText: null,
      stale: false,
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
    this.set({ text, stale: this.state.result !== null && text !== this.state.analyzedText, comparison: null });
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

  /** 기록 상세처럼 글과 장르를 함께 받아 바로 검사한다. */
  recheck(text: string, genre: Genre): void {
    this.runAnalysis(text, genre);
  }

  private runAnalysis(text: string, genre: Genre): void {
    this.history.clear();
    this.set({
      text,
      genre,
      result: analyze(text, genre),
      analyzedText: text,
      stale: false,
      ignored: new Set(),
      comparison: null,
    });
  }

  setIgnored(ignored: ReadonlySet<string>): void {
    this.set({ ignored });
  }

  setRevised(revised: string): void {
    this.set({ revised, comparison: null });
  }

  compareRevised(): void {
    this.set({ comparison: compare(this.state.text, this.state.revised, this.state.genre) });
  }
}
