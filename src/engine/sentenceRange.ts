import type { SentenceRange } from './types';

const MAX_RUNS = 6;

function sentenceNumbersOf(numbers: readonly number[]): number[] {
  if (!Array.isArray(numbers)) return [];
  const valid: number[] = [];
  for (const number of numbers) {
    if (typeof number !== 'number' || !Number.isFinite(number)) continue;
    const sentence = Math.trunc(number);
    if (sentence >= 1) valid.push(sentence);
  }
  return valid;
}

export function sentenceRangeOf(numbers: readonly number[]): SentenceRange | undefined {
  const valid = sentenceNumbersOf(numbers);
  if (valid.length === 0) return undefined;
  let first = valid[0];
  let last = valid[0];
  for (const number of valid) {
    if (number < first) first = number;
    if (number > last) last = number;
  }
  return { first, last };
}

export function describeSentenceNumbers(numbers: readonly number[]): string {
  const valid = sentenceNumbersOf(numbers);
  if (valid.length === 0) return '';
  const runs: Array<[number, number]> = [];
  for (const number of [...valid].sort((a, b) => a - b)) {
    const current = runs[runs.length - 1];
    if (current && number <= current[1] + 1) {
      current[1] = Math.max(current[1], number);
    } else {
      runs.push([number, number]);
    }
  }
  const parts = runs.slice(0, MAX_RUNS).map(([start, end]) => (start === end ? `${start}` : `${start}~${end}`));
  const omitted = runs.length - MAX_RUNS;
  return `${parts.join(', ')}번째${omitted > 0 ? ` 외 ${omitted}구간` : ''}`;
}
