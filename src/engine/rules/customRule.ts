import { GENRES, type Genre, type MatchRange, type Rule } from '../types';
import { compileRegexWithUnicodeFallback } from './regex';

export const CUSTOM_RULE_PREFIX = 'U-';
export const CUSTOM_RULE_SEVERITY = 'S2';
export const CUSTOM_RULE_PATTERN_MAX = 120;

export interface CustomRuleSource {
  id: string;
  name: string;
  pattern: string;
  prescription: string;
  genre: string;
}

type CharToken = string;

interface Quantifier {
  max: number;
}

interface SequenceItem {
  starts: ReadonlySet<CharToken>;
  quantifier: Quantifier | null;
  branches: ReadonlyArray<ReadonlyArray<SequenceItem>> | null;
}

const ANY = 'any';
const DIGIT = 'digit';
const WORD = 'word';
const SPACE = 'space';
const EMPTY_STARTS: ReadonlySet<CharToken> = new Set();
const ANY_STARTS: ReadonlySet<CharToken> = new Set([ANY]);
const DIGIT_STARTS: ReadonlySet<CharToken> = new Set([DIGIT]);
const WORD_STARTS: ReadonlySet<CharToken> = new Set([WORD]);
const SPACE_STARTS: ReadonlySet<CharToken> = new Set([SPACE]);

function isDigitChar(char: string): boolean {
  return char >= '0' && char <= '9';
}

function isWordChar(char: string): boolean {
  return /^[^\W]$/.test(char) || char === '_';
}

function isSpaceChar(char: string): boolean {
  return /\s/.test(char);
}

function charStarts(char: string): ReadonlySet<CharToken> {
  return new Set([`c:${char}`]);
}

function escapeStarts(char: string): ReadonlySet<CharToken> {
  if (char === 'd') return DIGIT_STARTS;
  if (char === 'w') return WORD_STARTS;
  if (char === 's') return SPACE_STARTS;
  if (char === 'D' || char === 'W' || char === 'S') return ANY_STARTS;
  if (char === 'b' || char === 'B' || char === 'A' || char === 'z' || char === 'G') return EMPTY_STARTS;
  if (char === 'n' || char === 'r' || char === 't' || char === 'f' || char === 'v') return SPACE_STARTS;
  if (isDigitChar(char) && char !== '0') return ANY_STARTS;
  if (char === 'p' || char === 'P') return ANY_STARTS;
  if (char === 'k') return ANY_STARTS;
  return charStarts(char);
}

function startsOverlap(left: ReadonlySet<CharToken>, right: ReadonlySet<CharToken>): boolean {
  if (left.has(ANY) || right.has(ANY)) return left.size > 0 && right.size > 0;
  for (const token of left) {
    if (right.has(token)) return true;
    if (token === DIGIT && right.has(WORD)) return true;
    if (token === WORD && right.has(DIGIT)) return true;
    if (token.startsWith('c:')) {
      const char = token.slice(2);
      if (isDigitChar(char) && right.has(DIGIT)) return true;
      if (isWordChar(char) && right.has(WORD)) return true;
      if (isSpaceChar(char) && right.has(SPACE)) return true;
    }
    if (token === DIGIT || token === WORD || token === SPACE) {
      for (const other of right) {
        if (!other.startsWith('c:')) continue;
        const char = other.slice(2);
        if (token === DIGIT && isDigitChar(char)) return true;
        if (token === WORD && isWordChar(char)) return true;
        if (token === SPACE && isSpaceChar(char)) return true;
      }
    }
  }
  return false;
}

interface ParsedPattern {
  branches: SequenceItem[][];
}

function parsePattern(source: string): ParsedPattern {
  let index = 0;

  function parseQuantifier(): Quantifier | null {
    const char = source[index];
    let quantifier: Quantifier | null = null;
    if (char === '*') {
      quantifier = { max: Infinity };
      index += 1;
    } else if (char === '+') {
      quantifier = { max: Infinity };
      index += 1;
    } else if (char === '?') {
      quantifier = { max: 1 };
      index += 1;
    } else if (char === '{') {
      const match = /^\{(\d+)(?:,(\d*))?\}/.exec(source.slice(index));
      if (match) {
        index += match[0].length;
        if (match[2] === undefined) quantifier = { max: Number(match[1]) };
        else if (match[2] === '') quantifier = { max: Infinity };
        else quantifier = { max: Number(match[2]) };
      }
    }
    if (quantifier && (source[index] === '?' || source[index] === '+')) index += 1;
    return quantifier;
  }

  function classStarts(): ReadonlySet<CharToken> {
    index += 1;
    let negated = false;
    if (source[index] === '^') {
      negated = true;
      index += 1;
    }
    const tokens = new Set<CharToken>();
    let first = true;
    while (index < source.length) {
      const char = source[index];
      if (char === ']' && !first) {
        index += 1;
        break;
      }
      first = false;
      if (char === '\\') {
        const escaped = source[index + 1] ?? '';
        for (const token of escapeStarts(escaped)) tokens.add(token);
        index += 2;
        continue;
      }
      if (source[index + 1] === '-' && source[index + 2] !== undefined && source[index + 2] !== ']') {
        const lo = char;
        const hi = source[index + 2] === '\\' ? '' : source[index + 2];
        if (hi) {
          if (isDigitChar(lo) && isDigitChar(hi)) tokens.add(DIGIT);
          else if (isWordChar(lo) && isWordChar(hi)) tokens.add(WORD);
          else if (isSpaceChar(lo) && isSpaceChar(hi)) tokens.add(SPACE);
          else tokens.add(ANY);
          index += 3;
          continue;
        }
      }
      for (const token of charStarts(char)) tokens.add(token);
      index += 1;
    }
    if (negated) return ANY_STARTS;
    return tokens;
  }

  function groupStarts(branches: SequenceItem[][]): ReadonlySet<CharToken> {
    const tokens = new Set<CharToken>();
    for (const branch of branches) {
      for (const item of branch) {
        if (item.starts.size === 0) continue;
        for (const token of item.starts) tokens.add(token);
        break;
      }
    }
    return tokens;
  }

  function parseSequence(): SequenceItem[] {
    const items: SequenceItem[] = [];
    while (index < source.length && source[index] !== '|' && source[index] !== ')') {
      const char = source[index];
      if (char === '\\') {
        const escaped = source[index + 1] ?? '';
        index += 2;
        if (escaped === 'k' && source[index] === '<') {
          const close = source.indexOf('>', index);
          index = close >= 0 ? close + 1 : source.length;
        } else if (escaped === 'p' || escaped === 'P') {
          if (source[index] === '{') {
            const close = source.indexOf('}', index);
            index = close >= 0 ? close + 1 : source.length;
          } else {
            index += 1;
          }
        } else if (escaped === 'x' && source[index] === '{') {
          const close = source.indexOf('}', index);
          index = close >= 0 ? close + 1 : source.length;
        } else if (escaped === 'u' && source[index] === '{') {
          const close = source.indexOf('}', index);
          index = close >= 0 ? close + 1 : source.length;
        }
        items.push({ starts: escapeStarts(escaped), quantifier: parseQuantifier(), branches: null });
        continue;
      }
      if (char === '[') {
        const starts = classStarts();
        items.push({ starts, quantifier: parseQuantifier(), branches: null });
        continue;
      }
      if (char === '(') {
        let branches: SequenceItem[][] | null = null;
        let lookaround = false;
        if (source.startsWith('(?:', index)) {
          index += 3;
          branches = parseAlternation();
        } else if (source.startsWith('(?=', index) || source.startsWith('(?!', index)) {
          index += 3;
          lookaround = true;
          branches = parseAlternation();
        } else if (source.startsWith('(?<=', index) || source.startsWith('(?<!', index)) {
          index += 4;
          lookaround = true;
          branches = parseAlternation();
        } else if (source.startsWith('(?<', index)) {
          const close = source.indexOf('>', index + 3);
          index = close >= 0 ? close + 1 : source.length;
          branches = parseAlternation();
        } else if (source.startsWith('(?', index)) {
          const colon = source.indexOf(':', index + 2);
          const paren = source.indexOf(')', index + 2);
          if (colon >= 0 && (paren < 0 || colon < paren)) {
            index = colon + 1;
            branches = parseAlternation();
          } else {
            index = paren >= 0 ? paren + 1 : source.length;
            items.push({ starts: EMPTY_STARTS, quantifier: null, branches: null });
            continue;
          }
        } else {
          index += 1;
          branches = parseAlternation();
        }
        if (source[index] === ')') index += 1;
        items.push({
          starts: lookaround ? EMPTY_STARTS : groupStarts(branches),
          quantifier: parseQuantifier(),
          branches,
        });
        continue;
      }
      if (char === '.') {
        index += 1;
        items.push({ starts: ANY_STARTS, quantifier: parseQuantifier(), branches: null });
        continue;
      }
      if (char === '^' || char === '$') {
        index += 1;
        items.push({ starts: EMPTY_STARTS, quantifier: parseQuantifier(), branches: null });
        continue;
      }
      const point = source.codePointAt(index) ?? char.charCodeAt(0);
      const text = String.fromCodePoint(point);
      index += text.length;
      items.push({ starts: charStarts(text), quantifier: parseQuantifier(), branches: null });
    }
    return items;
  }

  function parseAlternation(): SequenceItem[][] {
    const branches: SequenceItem[][] = [parseSequence()];
    while (source[index] === '|') {
      index += 1;
      branches.push(parseSequence());
    }
    return branches;
  }

  return { branches: parseAlternation() };
}

function repeats(quantifier: Quantifier | null): boolean {
  return quantifier !== null && quantifier.max > 1;
}

function branchContainsRepeater(branch: readonly SequenceItem[]): boolean {
  for (const item of branch) {
    if (repeats(item.quantifier)) return true;
    if (item.branches && item.branches.some(branchContainsRepeater)) return true;
  }
  return false;
}

function branchStart(branch: readonly SequenceItem[]): ReadonlySet<CharToken> {
  for (const item of branch) {
    if (item.starts.size > 0) return item.starts;
  }
  return EMPTY_STARTS;
}

function sequenceHasRisk(items: readonly SequenceItem[]): boolean {
  for (let position = 0; position < items.length; position += 1) {
    const item = items[position];
    if (item.branches && branchesHaveRisk(item.branches, item)) return true;
    const next = items[position + 1];
    if (
      next &&
      item.starts.size > 0 &&
      next.starts.size > 0 &&
      repeats(item.quantifier) &&
      repeats(next.quantifier) &&
      startsOverlap(item.starts, next.starts)
    ) {
      return true;
    }
  }
  return false;
}

function branchesHaveRisk(branches: ReadonlyArray<ReadonlyArray<SequenceItem>>, owner?: SequenceItem): boolean {
  if (owner && repeats(owner.quantifier)) {
    if (branches.some(branchContainsRepeater)) return true;
    if (branches.length > 1) {
      const starts = branches.map(branchStart);
      if (starts.some((start) => start.size === 0)) return true;
      for (let left = 0; left < starts.length; left += 1) {
        for (let right = left + 1; right < starts.length; right += 1) {
          if (startsOverlap(starts[left], starts[right])) return true;
        }
      }
    }
  }
  return branches.some(sequenceHasRisk);
}

export function hasExponentialBacktrackingShape(pattern: string): boolean {
  if ([...pattern].length > CUSTOM_RULE_PATTERN_MAX) return true;
  try {
    return branchesHaveRisk(parsePattern(pattern).branches);
  } catch {
    return true;
  }
}

function findAll(regex: RegExp, text: string): MatchRange[] {
  const ranges: MatchRange[] = [];
  for (const match of text.matchAll(regex)) {
    if (match.index !== undefined && match[0].length > 0) {
      ranges.push({ start: match.index, end: match.index + match[0].length });
    }
  }
  return ranges;
}

export function toCustomRule(source: CustomRuleSource): Rule {
  const blocked = hasExponentialBacktrackingShape(source.pattern);
  let regex: RegExp | null = null;
  if (!blocked) {
    try {
      regex = compileRegexWithUnicodeFallback(source.pattern, 'g');
    } catch {
      regex = null;
    }
  }
  return {
    id: `${CUSTOM_RULE_PREFIX}${source.id}`,
    source: 'custom',
    name: source.name,
    severity: CUSTOM_RULE_SEVERITY,
    prescription:
      source.genre === '전체'
        ? { 일반: source.prescription }
        : { [source.genre as Genre]: source.prescription },
    skipGenres: source.genre === '전체' ? [] : GENRES.filter((genre) => genre !== source.genre),
    restore: false,
    find: regex ? (text) => findAll(regex, text) : () => [],
  };
}

export function customRules(sources: readonly CustomRuleSource[]): Rule[] {
  return sources.map(toCustomRule);
}
