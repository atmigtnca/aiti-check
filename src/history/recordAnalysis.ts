import { type AnalysisResult, analyze } from '../engine/pipeline';
import type { CheckRecord } from './checkModel';

export interface RecordAnalysis {
  result: AnalysisResult;
  currentHitCount: number;
  matchesStored: boolean;
}

export function recordAnalysis(record: Pick<CheckRecord, 'text' | 'genre' | 'hitCount'>): RecordAnalysis {
  const result = analyze(record.text, record.genre);
  return { result, currentHitCount: result.spans.length, matchesStored: result.spans.length === record.hitCount };
}
