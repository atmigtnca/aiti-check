import type { MatchRange, Rule } from '../types';

const POLITE_ENDINGS: readonly (readonly [string, string])[] = [
  ['아닙니다', '아니다'],
  ['하겠습니다', '하다'],
  ['겠습니다', '다'],
  ['합니다', '하다'],
  ['됩니다', '되다'],
  ['입니다', '이다'],
  ['이에요', '이다'],
  ['될 거예요', '된다'],
  ['될 거에요', '된다'],
  ['될 겁니다', '된다'],
  ['될 것입니다', '된다'],
  ['될게요', '된다'],
  ['되겠습니다', '된다'],
  ['되겠어요', '된다'],
  ['되겠네요', '된다'],
  ['되겠죠', '된다'],
  ['줘요', '줍'],
  ['돼서', '되고'],
  ['되어', '되고'],
  ['돼요', '된다'],
  ['되네요', '된다'],
  ['되죠', '된다'],
  ['해요', '하다'],
  ['예요', '이다'],
  ['겠어요', '다'],
  ['일 겁니다', '이다'],
  ['일겁니다', '이다'],
  ['이겠네요', '이다'],
  ['이겠죠', '이다'],
  ['하네요', '하다'],
  ['이네요', '이다'],
  ['하죠', '하다'],
  ['이죠', '이다'],
  ['겠네요', '다'],
  ['겠죠', '다'],
  ['습니다', '다'],
  ['어요', '다'],
  ['아요', '다'],
  ['네요', '다'],
  ['죠', '다'],
];

const HANGUL_SYLLABLE_BASE = 0xac00;
const HANGUL_SYLLABLE_LAST = 0xd7a3;
const HANGUL_FINAL_COUNT = 28;
const HANGUL_FINAL_BIEUP = 17;

function contractedStem(text: string, index: number): string | undefined {
  const code = text.charCodeAt(index);
  if (code < HANGUL_SYLLABLE_BASE || code > HANGUL_SYLLABLE_LAST) return undefined;
  if ((code - HANGUL_SYLLABLE_BASE) % HANGUL_FINAL_COUNT !== HANGUL_FINAL_BIEUP) return undefined;
  if (!text.startsWith('니다', index + 1)) return undefined;
  return String.fromCharCode(code - HANGUL_FINAL_BIEUP);
}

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
    const stem = ending === undefined ? contractedStem(text, index) : undefined;
    if (ending === undefined && stem === undefined) {
      chars.push(text[index]);
      starts.push(index);
      ends.push(index + 1);
      index += 1;
      continue;
    }
    const target = ending === undefined ? stem + '다' : ending[1];
    const sourceEnd = ending === undefined ? index + 1 + '니다'.length : index + ending[0].length;
    for (const char of target) {
      chars.push(char);
      starts.push(index);
      ends.push(sourceEnd);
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
  const foldedRanges = rule.find(folded.text).map((match) => fromFolded(folded, match));
  const seen = new Map<string, MatchRange>();
  for (const match of rule.find(text)) {
    const contained = foldedRanges.some((range) => match.start >= range.start && match.end <= range.end);
    if (!contained) seen.set(`${match.start}:${match.end}`, match);
  }
  for (const range of foldedRanges) seen.set(`${range.start}:${range.end}`, range);
  return [...seen.values()];
}
