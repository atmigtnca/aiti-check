import { visibleResult } from '../engine/ignored';
import type { Comparison } from './compare';
import { describeSentenceDiff, sentenceDiff } from './sentenceDiff';

export interface SummaryRow {
  label: string;
  before: string;
  after: string;
  change: string;
  tone: 'better' | 'worse' | 'same';
}

const signed = (value: number): string => (value > 0 ? `+${value}` : `${value}`);
const count = (value: number): string => `${value}개`;
const toneOf = (delta: number): SummaryRow['tone'] => (delta < 0 ? 'better' : delta > 0 ? 'worse' : 'same');

export function comparisonSummary(comparison: Comparison, ignored: ReadonlySet<string> = new Set()): SummaryRow[] {
  const before = comparison.before;
  const after = visibleResult(comparison.after, ignored);
  const scoreDelta = Math.round((after.score.per100 - before.score.per100) * 100) / 100;
  const hits = after.spans.length - before.spans.length;
  const warnings = after.warnings.length - before.warnings.length;
  const gradeChanged = before.score.grade !== after.score.grade;
  const sentenceChanges = sentenceDiff(
    before.doc.proseSentences().map((sentence) => sentence.visible),
    after.doc.proseSentences().map((sentence) => sentence.visible),
  );
  return [
    {
      label: '점수(100자당)',
      before: `${before.score.per100}`,
      after: `${after.score.per100}`,
      change: signed(scoreDelta),
      tone: toneOf(scoreDelta),
    },
    {
      label: '등급',
      before: before.score.grade,
      after: after.score.grade,
      change: gradeChanged ? '바뀜' : '그대로',
      tone: gradeChanged && after.score.per100 < before.score.per100 ? 'better' : gradeChanged ? 'worse' : 'same',
    },
    { label: '걸린 곳', before: count(before.spans.length), after: count(after.spans.length), change: `${signed(hits)}개`, tone: toneOf(hits) },
    { label: '문서 경고', before: count(before.warnings.length), after: count(after.warnings.length), change: `${signed(warnings)}개`, tone: toneOf(warnings) },
    {
      label: '본문 글자 수',
      before: `${before.doc.bodyChars()}자`,
      after: `${after.doc.bodyChars()}자`,
      change: `${signed(after.doc.bodyChars() - before.doc.bodyChars())}자`,
      tone: 'same',
    },
    {
      label: '문장 수',
      before: count(before.doc.proseSentences().length),
      after: count(after.doc.proseSentences().length),
      change: `${signed(after.doc.proseSentences().length - before.doc.proseSentences().length)}개`,
      tone: 'same',
    },
    {
      label: '바뀐 문장',
      before: `${before.doc.proseSentences().length}문장 중 그대로 ${sentenceChanges.sameCount}개`,
      after: `${after.doc.proseSentences().length}문장 중 그대로 ${sentenceChanges.sameCount}개`,
      change: describeSentenceDiff(sentenceChanges),
      tone: 'same',
    },
  ];
}
