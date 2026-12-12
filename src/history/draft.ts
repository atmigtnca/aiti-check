import type { AnalysisResult } from '../engine/pipeline';
import { type CheckDraft, MAX_TOP_HITS, type TopHit } from './checkModel';

/** 걸린 항목 상위 10개. 무게가 같으면 글에서 앞선 것을 먼저 둔다. */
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

/** 검사 결과와 원문에서 저장할 값을 모은다. 제목은 저장소가 원문 앞 30자로 채운다. */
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
