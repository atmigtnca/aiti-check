import { type AnalysisResult, analyze } from '../engine/pipeline';
import type { Rule } from '../engine/types';
import type { CheckRecord } from './checkModel';

export interface RecordAnalysis {
  result: AnalysisResult;
  currentHitCount: number;
  matchesStored: boolean;
}

export function recordAnalysis(
  record: Pick<CheckRecord, 'text' | 'genre' | 'hitCount'>,
  rules: readonly Rule[] = [],
): RecordAnalysis {
  const result = analyze(record.text, record.genre, undefined, rules);
  return { result, currentHitCount: result.spans.length, matchesStored: result.spans.length === record.hitCount };
}
