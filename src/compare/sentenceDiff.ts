import { measureChangeRate } from './compare';

export type SentenceChange = '같음' | '바뀜' | '지움' | '더함';

export interface SentencePair {
  index: number;
  kind: SentenceChange;
  before: string;
  after: string;
  rate: number;
}

export interface SentenceDiff {
  pairs: SentencePair[];
  sameCount: number;
  changedCount: number;
  removedCount: number;
  addedCount: number;
}

interface Step {
  before?: string;
  after?: string;
}

const MAX_ALIGN_CELLS = 1_000_000;

function byPosition(before: readonly string[], after: readonly string[]): Step[] {
  const steps: Step[] = [];
  const length = Math.max(before.length, after.length);
  for (let k = 0; k < length; k++) steps.push({ before: before[k], after: after[k] });
  return steps;
}

function commonTable(before: readonly string[], after: readonly string[]): Uint32Array {
  const width = after.length + 1;
  const table = new Uint32Array((before.length + 1) * width);
  for (let i = before.length - 1; i >= 0; i--) {
    const row = i * width;
    const next = row + width;
    for (let j = after.length - 1; j >= 0; j--) {
      if (before[i] === after[j]) {
        table[row + j] = table[next + j + 1] + 1;
      } else {
        const down = table[next + j];
        const right = table[row + j + 1];
        table[row + j] = down >= right ? down : right;
      }
    }
  }
  return table;
}

function align(before: readonly string[], after: readonly string[]): Step[] {
  if (before.length === 0 || after.length === 0) return byPosition(before, after);
  if ((before.length + 1) * (after.length + 1) > MAX_ALIGN_CELLS) return byPosition(before, after);
  const table = commonTable(before, after);
  const width = after.length + 1;
  const steps: Step[] = [];
  let pendingBefore: string[] = [];
  let pendingAfter: string[] = [];
  const flush = (): void => {
    const count = Math.max(pendingBefore.length, pendingAfter.length);
    for (let k = 0; k < count; k++) steps.push({ before: pendingBefore[k], after: pendingAfter[k] });
    pendingBefore = [];
    pendingAfter = [];
  };
  let i = 0;
  let j = 0;
  while (i < before.length && j < after.length) {
    if (before[i] === after[j]) {
      flush();
      steps.push({ before: before[i], after: after[j] });
      i++;
      j++;
    } else if (table[(i + 1) * width + j] >= table[i * width + j + 1]) {
      pendingBefore.push(before[i]);
      i++;
    } else {
      pendingAfter.push(after[j]);
      j++;
    }
  }
  while (i < before.length) pendingBefore.push(before[i++]);
  while (j < after.length) pendingAfter.push(after[j++]);
  flush();
  return steps;
}

function pairOf(index: number, step: Step): SentencePair {
  if (step.before !== undefined && step.after !== undefined) {
    if (step.before === step.after) return { index, kind: '같음', before: step.before, after: step.after, rate: 0 };
    return { index, kind: '바뀜', before: step.before, after: step.after, rate: measureChangeRate(step.before, step.after).rate };
  }
  if (step.before !== undefined) return { index, kind: '지움', before: step.before, after: '', rate: 1 };
  return { index, kind: '더함', before: '', after: step.after ?? '', rate: 1 };
}

export function sentenceDiff(before: readonly string[], after: readonly string[]): SentenceDiff {
  const pairs = align(before, after).map((step, position) => pairOf(position + 1, step));
  return {
    pairs,
    sameCount: pairs.filter((pair) => pair.kind === '같음').length,
    changedCount: pairs.filter((pair) => pair.kind === '바뀜').length,
    removedCount: pairs.filter((pair) => pair.kind === '지움').length,
    addedCount: pairs.filter((pair) => pair.kind === '더함').length,
  };
}

export function describeSentenceDiff(diff: SentenceDiff): string {
  const parts = [`바뀐 문장 ${diff.changedCount}개`];
  if (diff.removedCount > 0) parts.push(`빠진 문장 ${diff.removedCount}개`);
  if (diff.addedCount > 0) parts.push(`새 문장 ${diff.addedCount}개`);
  parts.push(`그대로 ${diff.sameCount}개`);
  return parts.join(' · ');
}

export function sentenceChangeLabel(pair: SentencePair): string {
  if (pair.kind === '바뀜') return `변경률 ${Math.round(pair.rate * 100)}%`;
  if (pair.kind === '지움') return '고친 글에서 빠짐';
  if (pair.kind === '더함') return '고친 글에 새로 생김';
  return '그대로';
}
