import type { MatchRange, Rule } from '../types';

const POLITE_ENDINGS: readonly (readonly [string, string])[] = [
  ['아닙니다', '아니다'],
  ['합니다', '하다'],
  ['됩니다', '되다'],
  ['입니다', '이다'],
  ['습니다', '다'],
];

interface FoldedText {
  text: string;
  starts: number[];
  ends: number[];
}

function endingAt(text: string, index: number): readonly [string, string] | undefined {
  return POLITE_ENDINGS.find(([source]) => text.startsWith(source, index));
}

export function foldPoliteEndings(text: string): string {
  return fold(text).text;
}

let lastSource = '';
let lastFolded: FoldedText = { text: '', starts: [], ends: [] };

function fold(text: string): FoldedText {
  if (text === lastSource) return lastFolded;
  const folded = foldOnce(text);
  lastSource = text;
  lastFolded = folded;
  return folded;
}

function foldOnce(text: string): FoldedText {
  const chars: string[] = [];
  const starts: number[] = [];
  const ends: number[] = [];
  let index = 0;
  while (index < text.length) {
    const ending = endingAt(text, index);
    if (ending === undefined) {
      chars.push(text[index]);
      starts.push(index);
      ends.push(index + 1);
      index += 1;
      continue;
    }
    const [source, target] = ending;
    const sourceEnd = index + source.length;
    const middle = index + Math.floor(source.length / 2);
    for (const [offset, char] of [...target].entries()) {
      chars.push(char);
      if (target.length === 1) {
        starts.push(index);
        ends.push(sourceEnd);
      } else if (offset === 0) {
        starts.push(index);
        ends.push(middle);
      } else {
        starts.push(middle);
        ends.push(sourceEnd);
      }
    }
    index = sourceEnd;
  }
  return { text: chars.join(''), starts, ends };
}

function fromFolded(folded: FoldedText, match: MatchRange): MatchRange {
  const start = folded.starts[match.start];
  const end = folded.ends[match.end - 1];
  return { start, end };
}

export function koreanFormMatches(rule: Rule, text: string): MatchRange[] {
  const folded = fold(text);
  if (folded.text === text) return rule.find(text);
  const seen = new Map<string, MatchRange>();
  for (const match of rule.find(text)) seen.set(`${match.start}:${match.end}`, match);
  for (const match of rule.find(folded.text)) {
    const range = fromFolded(folded, match);
    seen.set(`${range.start}:${range.end}`, range);
  }
  return [...seen.values()];
}
