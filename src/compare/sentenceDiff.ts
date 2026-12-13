import { measureChangeRate } from './compare';

export type SentenceChange = '같음' | '바뀜' | '지움' | '더함';

export interface SentenceFold {
  kind: '합침' | '나눔';
  count: number;
}

export interface SentencePair {
  index: number;
  kind: SentenceChange;
  before: string;
  after: string;
  rate: number;
  fold?: SentenceFold;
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
  fold?: SentenceFold;
}

const MAX_ALIGN_CELLS = 1_000_000;
const MAX_WORD_CELLS = 250_000;
const FOLD_CONTAINMENT = 0.6;
const PART_CONTAINMENT = 0.5;
const MAX_SIMILAR_RATE = 0.5;
const NEARBY_PAIR_WINDOW = 16;
const WORD_SEPARATOR = /\s+/;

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

function pairBySimilarity(steps: Step[], before: readonly string[], after: readonly string[]): void {
  const beforeWords = before.map(words);
  const afterWords = after.map(words);
  const candidates: Array<{ beforeIndex: number; afterIndex: number; rate: number }> = [];
  beforeWords.forEach((left, beforeIndex) => {
    const first = Math.max(0, beforeIndex - NEARBY_PAIR_WINDOW);
    const last = Math.min(after.length - 1, beforeIndex + NEARBY_PAIR_WINDOW);
    for (let afterIndex = first; afterIndex <= last; afterIndex++) {
      const right = afterWords[afterIndex];
      const longest = Math.max(left.length, right.length);
      if (longest === 0 || left.length * right.length > MAX_WORD_CELLS) continue;
      const rate = wordDistance(left, right) / longest;
      if (rate < MAX_SIMILAR_RATE) candidates.push({ beforeIndex, afterIndex, rate });
    }
  });
  candidates.sort(
    (left, right) =>
      left.rate - right.rate ||
      Math.abs(left.beforeIndex - left.afterIndex) - Math.abs(right.beforeIndex - right.afterIndex) ||
      left.beforeIndex - right.beforeIndex ||
      left.afterIndex - right.afterIndex,
  );
  const partnerByBefore = new Map<number, number>();
  const matchedAfter = new Set<number>();
  for (const candidate of candidates) {
    if (partnerByBefore.has(candidate.beforeIndex) || matchedAfter.has(candidate.afterIndex)) continue;
    partnerByBefore.set(candidate.beforeIndex, candidate.afterIndex);
    matchedAfter.add(candidate.afterIndex);
  }
  const remainingAfter = after
    .map((_, index) => index)
    .filter((index) => !matchedAfter.has(index));
  let remainingCursor = 0;
  before.forEach((_, beforeIndex) => {
    if (partnerByBefore.has(beforeIndex)) return;
    const afterIndex = remainingAfter[remainingCursor];
    if (afterIndex === undefined) return;
    remainingCursor++;
    partnerByBefore.set(beforeIndex, afterIndex);
    matchedAfter.add(afterIndex);
  });
  const partnerByAfter = new Map<number, number>();
  partnerByBefore.forEach((afterIndex, beforeIndex) => partnerByAfter.set(afterIndex, beforeIndex));
  const events: Array<{ key: number; sub: number; step: Step }> = [];
  partnerByBefore.forEach((afterIndex, beforeIndex) => {
    events.push({
      key: beforeIndex,
      sub: afterIndex,
      step: { before: before[beforeIndex], after: after[afterIndex] },
    });
  });
  before.forEach((sentence, beforeIndex) => {
    if (!partnerByBefore.has(beforeIndex)) events.push({ key: beforeIndex, sub: -1, step: { before: sentence } });
  });
  after.forEach((sentence, afterIndex) => {
    if (matchedAfter.has(afterIndex)) return;
    let previousBefore = -1;
    partnerByAfter.forEach((beforeIndex, partnerAfter) => {
      if (partnerAfter < afterIndex && beforeIndex > previousBefore) previousBefore = beforeIndex;
    });
    events.push({ key: previousBefore + 0.5 + afterIndex * 0.000001, sub: afterIndex, step: { after: sentence } });
  });
  events.sort((left, right) => left.key - right.key || left.sub - right.sub);
  events.forEach((event) => steps.push(event.step));
}

function pairBlock(steps: Step[], before: readonly string[], after: readonly string[]): void {
  if (before.length > 1 && after.length === 1 && mergedAtLeast(before, after[0])) {
    steps.push({ before: before.join(' '), after: after[0], fold: { kind: '합침', count: before.length } });
    return;
  }
  if (before.length === 1 && after.length > 1 && splitAtLeast(before[0], after)) {
    steps.push({ before: before[0], after: after.join(' '), fold: { kind: '나눔', count: after.length } });
    return;
  }
  if (before.length > 0 && after.length > 0) {
    pairBySimilarity(steps, before, after);
    return;
  }
  const count = Math.max(before.length, after.length);
  for (let k = 0; k < count; k++) steps.push({ before: before[k], after: after[k] });
}

function align(before: readonly string[], after: readonly string[]): Step[] {
  if (before.length === 0 || after.length === 0) return byPosition(before, after);
  if ((before.length + 1) * (after.length + 1) > MAX_ALIGN_CELLS) return alignByAnchors(before, after);
  const table = commonTable(before, after);
  const width = after.length + 1;
  const steps: Step[] = [];
  let pendingBefore: string[] = [];
  let pendingAfter: string[] = [];
  const flush = (): void => {
    pairBlock(steps, pendingBefore, pendingAfter);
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

function anchorPairs(before: readonly string[], after: readonly string[]): Array<readonly [number, number]> {
  const afterPositions = new Map<string, number[]>();
  after.forEach((sentence, index) => {
    const positions = afterPositions.get(sentence);
    if (positions) positions.push(index);
    else afterPositions.set(sentence, [index]);
  });
  const beforeCounts = new Map<string, number>();
  before.forEach((sentence) => beforeCounts.set(sentence, (beforeCounts.get(sentence) ?? 0) + 1));
  const candidates: Array<readonly [number, number]> = [];
  const offered = new Set<string>();
  const offer = (beforeIndex: number, afterIndex: number): void => {
    const key = `${beforeIndex}:${afterIndex}`;
    if (offered.has(key)) return;
    offered.add(key);
    candidates.push([beforeIndex, afterIndex]);
  };
  const ranks = new Map<string, number>();
  before.forEach((sentence, beforeIndex) => {
    const positions = afterPositions.get(sentence);
    if (positions?.length === 1) offer(beforeIndex, positions[0]);
    const rank = ranks.get(sentence) ?? 0;
    ranks.set(sentence, rank + 1);
    if (!positions) return;
    if (rank < positions.length) offer(beforeIndex, positions[rank]);
    const reverseRank = positions.length - (beforeCounts.get(sentence) ?? 0) + rank;
    if (reverseRank >= 0 && reverseRank < positions.length) offer(beforeIndex, positions[reverseRank]);
  });
  candidates.sort((left, right) => left[0] - right[0] || right[1] - left[1]);
  const tails: number[] = [];
  const previous = candidates.map(() => -1);
  candidates.forEach((candidate, candidateIndex) => {
    let low = 0;
    let high = tails.length;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if (candidates[tails[middle]][1] < candidate[1]) low = middle + 1;
      else high = middle;
    }
    if (low > 0) previous[candidateIndex] = tails[low - 1];
    if (low === tails.length) tails.push(candidateIndex);
    else tails[low] = candidateIndex;
  });
  const anchors: Array<readonly [number, number]> = [];
  for (let index = tails[tails.length - 1]; index !== undefined && index !== -1; index = previous[index]) {
    anchors.push(candidates[index]);
  }
  return anchors.reverse();
}

function alignByAnchors(before: readonly string[], after: readonly string[]): Step[] {
  const steps: Step[] = [];
  let previousBefore = -1;
  let previousAfter = -1;
  const stops: Array<readonly [number, number]> = [...anchorPairs(before, after), [before.length, after.length]];
  for (const [beforeIndex, afterIndex] of stops) {
    pairBlock(steps, before.slice(previousBefore + 1, beforeIndex), after.slice(previousAfter + 1, afterIndex));
    if (beforeIndex < before.length) steps.push({ before: before[beforeIndex], after: after[afterIndex] });
    previousBefore = beforeIndex;
    previousAfter = afterIndex;
  }
  return steps;
}

function pairOf(index: number, step: Step): SentencePair {
  if (step.before !== undefined && step.after !== undefined) {
    if (step.fold === undefined && step.before === step.after) {
      return { index, kind: '같음', before: step.before, after: step.after, rate: 0 };
    }
    const rate = wordChangeRate(step.before, step.after);
    return step.fold === undefined
      ? { index, kind: '바뀜', before: step.before, after: step.after, rate }
      : { index, kind: '바뀜', before: step.before, after: step.after, rate, fold: step.fold };
  }
  if (step.before !== undefined) return { index, kind: '지움', before: step.before, after: '', rate: 1 };
  return { index, kind: '더함', before: '', after: step.after ?? '', rate: 1 };
}

function containment(source: readonly string[], target: readonly string[]): number {
  if (source.length === 0) return 1;
  const pool = new Map<string, number>();
  for (const word of target) pool.set(word, (pool.get(word) ?? 0) + 1);
  let matched = 0;
  for (const word of source) {
    const available = pool.get(word) ?? 0;
    if (available > 0) {
      matched++;
      pool.set(word, available - 1);
    }
  }
  return matched / source.length;
}

function mergedAtLeast(originals: readonly string[], merged: string): boolean {
  const pool = words(merged);
  return originals.every((sentence) => containment(words(sentence), pool) >= FOLD_CONTAINMENT);
}

function splitAtLeast(original: string, parts: readonly string[]): boolean {
  const source = words(original);
  return (
    containment(source, words(parts.join(' '))) >= FOLD_CONTAINMENT &&
    parts.every((part) => containment(words(part), source) >= PART_CONTAINMENT)
  );
}

function words(text: string): string[] {
  const trimmed = text.trim();
  return trimmed === '' ? [] : trimmed.split(WORD_SEPARATOR);
}

function wordDistance(left: readonly string[], right: readonly string[]): number {
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  let current = new Array<number>(right.length + 1);
  for (let i = 1; i <= left.length; i++) {
    current[0] = i;
    for (let j = 1; j <= right.length; j++) {
      const substitute = previous[j - 1] + (left[i - 1] === right[j - 1] ? 0 : 1);
      const remove = previous[j] + 1;
      const add = current[j - 1] + 1;
      current[j] = Math.min(substitute, remove, add);
    }
    const swap = previous;
    previous = current;
    current = swap;
  }
  return previous[right.length];
}

export function wordChangeRate(before: string, after: string): number {
  const left = words(before);
  const right = words(after);
  const longest = Math.max(left.length, right.length);
  if (longest === 0) return 0;
  if (left.length * right.length > MAX_WORD_CELLS) return measureChangeRate(before, after).rate;
  return Math.round((wordDistance(left, right) / longest) * 1000) / 1000;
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
  if (pair.kind === '바뀜') {
    const base = `변경률 ${Math.round(pair.rate * 100)}%`;
    if (pair.fold === undefined) return base;
    return pair.fold.kind === '합침'
      ? `${base} · 원문 문장 ${pair.fold.count}개를 하나로 합친 것으로 봄`
      : `${base} · 한 문장이 ${pair.fold.count}개로 나뉜 것으로 봄`;
  }
  if (pair.kind === '지움') return '고친 글에서 빠짐';
  if (pair.kind === '더함') return '고친 글에 새로 생김';
  return '그대로';
}
