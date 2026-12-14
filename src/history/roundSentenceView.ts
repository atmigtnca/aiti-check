import { describeSentenceDiff, sentenceChangeLabel, sentenceDiff, type SentencePair } from '../compare/sentenceDiff';
import { buildDocument } from '../engine/document';

export interface RoundSentenceRow {
  index: number;
  label: string;
  before: string;
  after: string;
  kind: SentencePair['kind'];
  beforeNumber: number | null;
  afterNumber: number | null;
  beforeNumbers: readonly number[];
  afterNumbers: readonly number[];
}

export interface RoundSentenceView {
  summary: string;
  rows: RoundSentenceRow[];
  total: number;
}

function textOf(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export function roundSentenceView(original: string, revised: string): RoundSentenceView {
  const diff = sentenceDiff(
    buildDocument(textOf(original))
      .proseSentences()
      .map((sentence) => sentence.visible),
    buildDocument(textOf(revised))
      .proseSentences()
      .map((sentence) => sentence.visible),
  );
  const rows: RoundSentenceRow[] = [];
  let beforeSeen = 0;
  let afterSeen = 0;
  for (const pair of diff.pairs) {
    const beforeCount = pair.kind === '더함' ? 0 : pair.fold?.kind === '합침' ? pair.fold.count : 1;
    const afterCount = pair.kind === '지움' ? 0 : pair.fold?.kind === '나눔' ? pair.fold.count : 1;
    if (pair.kind !== '같음') {
      const beforeNumbers = Array.from({ length: beforeCount }, (_, offset) => beforeSeen + offset + 1);
      const afterNumbers = Array.from({ length: afterCount }, (_, offset) => afterSeen + offset + 1);
      rows.push({
        index: pair.index,
        label: sentenceChangeLabel(pair),
        before: pair.before,
        after: pair.after,
        kind: pair.kind,
        beforeNumber: beforeNumbers[0] ?? null,
        afterNumber: afterNumbers[0] ?? null,
        beforeNumbers,
        afterNumbers,
      });
    }
    beforeSeen += beforeCount;
    afterSeen += afterCount;
  }
  return {
    summary: describeSentenceDiff(diff),
    rows,
    total: rows.length,
  };
}
