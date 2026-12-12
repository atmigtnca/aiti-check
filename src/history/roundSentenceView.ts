import { describeSentenceDiff, sentenceChangeLabel, sentenceDiff, type SentencePair } from '../compare/sentenceDiff';
import { buildDocument } from '../engine/document';

export interface RoundSentenceRow {
  index: number;
  label: string;
  before: string;
  after: string;
  kind: SentencePair['kind'];
}

export interface RoundSentenceView {
  summary: string;
  rows: RoundSentenceRow[];
  total: number;
}

export function roundSentenceView(original: string, revised: string): RoundSentenceView {
  const diff = sentenceDiff(
    buildDocument(original)
      .sentences()
      .map((sentence) => sentence.text),
    buildDocument(revised)
      .sentences()
      .map((sentence) => sentence.text),
  );
  const changed = diff.pairs.filter((pair) => pair.kind !== '같음');
  return {
    summary: describeSentenceDiff(diff),
    rows: changed.map((pair) => ({
      index: pair.index,
      label: sentenceChangeLabel(pair),
      before: pair.before,
      after: pair.after,
      kind: pair.kind,
    })),
    total: changed.length,
  };
}
