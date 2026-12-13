import { type AnalysisResult, analyze } from '../engine/pipeline';
import { GENRES, type Genre, type Rule } from '../engine/types';
import type { CheckRecord } from './checkModel';
import { type RoundRemaining, roundRemainingFromResult } from './rounds';

export function reanalyzeRecord(record: Pick<CheckRecord, 'text' | 'genre'>, rules: readonly Rule[] = []): AnalysisResult {
  const text = typeof record?.text === 'string' ? record.text : '';
  const genre: Genre = GENRES.includes(record?.genre) ? record.genre : '일반';
  return analyze(text, genre, undefined, Array.isArray(rules) ? rules : []);
}

export function roundRemaining(text: string, genre: Genre, rules: readonly Rule[] = [], limit = 3): RoundRemaining {
  return roundRemainingFromResult(reanalyzeRecord({ text, genre }, rules), limit);
}
