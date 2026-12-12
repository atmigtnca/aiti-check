import { type AnalysisResult, analyze } from '../engine/pipeline';
import type { Rule } from '../engine/types';
import type { CheckRecord } from './checkModel';

export function reanalyzeRecord(record: Pick<CheckRecord, 'text' | 'genre'>, rules: readonly Rule[] = []): AnalysisResult {
  return analyze(record.text, record.genre, undefined, rules);
}
