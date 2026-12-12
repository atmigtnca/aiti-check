import type { AnalysisResult } from '../engine/pipeline';
import { type CheckDraft, MAX_TOP_HITS, type TopHit } from './checkModel';

export function topHitsOf(result: AnalysisResult): TopHit[] {
  return [...result.spans]
    .sort((a, b) => b.weight - a.weight || a.start - b.start)
    .slice(0, MAX_TOP_HITS)
    .map((span) => ({
      ruleId: span.ruleId,
      label: span.name,
      sentence: result.doc.sentenceAt(span.start)?.index ?? 0,
    }));
}

export function draftOf(result: AnalysisResult, text: string): CheckDraft {
  return {
    genre: result.genre,
    text,
    score: result.score.per100,
    grade: result.score.grade,
    hitCount: result.spans.length,
    topHits: topHitsOf(result),
  };
}
