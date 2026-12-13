import lexicon from '../../../third_party/im-not-ai/lexicon.json';
import { GENRES, type Genre, type LexiconTier, type MatchRange, type Rule } from '../types';
import { literalFilter, mayMatch } from './literalPrefilter';
import { compileRegexWithUnicodeFallback } from './regex';

export interface LexiconEntry {
  id: string;
  headword: string;
  tier: string;
  regex: string;
  regex_exclude: string | null;
  change_when: Record<string, string>;
  keep_when: Record<string, string>;
  how: Record<string, string>;
  skip_genres: string[];
  restore: boolean;
  test_positive: string;
  test_negative: string | null;
}

export const EXCLUDE_CONTEXT_CHARS = 12;
export const SCAN_CORE_CHARS = 1024;
export const SCAN_OVERLAP_CHARS = 320;

const EXTRA_EXCLUDE_SOURCES: Readonly<Record<string, string>> = {
  'WEB-007': '깨\\s?닫',
};

const MIN_OCCURRENCES: Readonly<Record<string, number>> = {
  'WEB-066': 2,
  'WEB-078': 2,
  'INJ-14': 2,
};

const TIER_OVERRIDES: Readonly<Record<string, LexiconTier>> = {
  'INJ-09': 'strong',
  'X-15': 'strong',
};

export class LexiconRuleAdapter {
  constructor(private readonly entry: LexiconEntry) {}

  toRule(): Rule {
    const e = this.entry;
    const rx = compileRegexWithUnicodeFallback(e.regex, 'g');
    const excludeSources = [e.regex_exclude, EXTRA_EXCLUDE_SOURCES[e.id]]
      .filter((source): source is string => source !== null && source !== undefined)
      .map((source) => `(?:${source})`)
      .join('|');
    const ex = excludeSources ? compileRegexWithUnicodeFallback(excludeSources) : null;
    const filter = literalFilter(e.regex);
    return {
      id: e.id,
      source: 'lexicon',
      name: e.headword,
      tier: TIER_OVERRIDES[e.id] ?? (e.tier as LexiconTier),
      prescription: e.how as Rule['prescription'],
      changeWhen: e.change_when as Rule['prescription'],
      keepWhen: e.keep_when as Rule['prescription'],
      skipGenres: e.skip_genres as Genre[],
      restore: e.restore,
      find(text: string): MatchRange[] {
        if (!mayMatch(filter, text)) return [];
        const out: MatchRange[] = [];
        for (const range of findRangesAcrossChunks(rx, text)) {
          if (ex) {
            const win = text.slice(Math.max(0, range.start - EXCLUDE_CONTEXT_CHARS), range.end + EXCLUDE_CONTEXT_CHARS);
            if (ex.test(win)) continue;
          }
          out.push(range);
        }
        return out.length >= (MIN_OCCURRENCES[e.id] ?? 1) ? out : [];
      },
    };
  }
}

interface WindowScan {
  start: number;
  end: number;
}

function coreStartingMatches(rx: RegExp, text: string, windowStart: number, windowEnd: number, coreStart: number, coreEnd: number): WindowScan[] {
  const out: WindowScan[] = [];
  const window = text.slice(windowStart, windowEnd);
  for (const match of window.matchAll(rx)) {
    const start = windowStart + match.index;
    const end = start + match[0].length;
    if (end === start || start < coreStart || start >= coreEnd) continue;
    out.push({ start, end });
  }
  return out;
}

function findRangesAcrossChunks(rx: RegExp, text: string): MatchRange[] {
  if (text.length <= SCAN_CORE_CHARS + SCAN_OVERLAP_CHARS) {
    return [...text.matchAll(rx)]
      .filter((m) => m[0].length > 0)
      .map((m) => ({ start: m.index, end: m.index + m[0].length }));
  }
  const found = new Map<string, MatchRange>();
  for (let core = 0; core < text.length; core += SCAN_CORE_CHARS) {
    const coreEnd = Math.min(text.length, core + SCAN_CORE_CHARS);
    const windowStart = Math.max(0, core - SCAN_OVERLAP_CHARS);
    const windowEnd = Math.min(text.length, coreEnd + SCAN_OVERLAP_CHARS);
    const scanned = coreStartingMatches(rx, text, windowStart, windowEnd, core, coreEnd);
    for (const match of scanned) {
      if (match.end === windowEnd && windowEnd < text.length) {
        const widerEnd = Math.min(text.length, coreEnd + SCAN_OVERLAP_CHARS * 2);
        const retried = coreStartingMatches(rx, text, windowStart, widerEnd, core, coreEnd).find((next) => next.start === match.start);
        if (!retried || (retried.end === widerEnd && widerEnd < text.length)) continue;
        found.set(`${retried.start}:${retried.end}`, retried);
        continue;
      }
      found.set(`${match.start}:${match.end}`, match);
    }
  }
  return [...found.values()].sort((a, b) => a.start - b.start || b.end - a.end);
}

const LEXICON_TIERS: readonly string[] = ['change', 'conditional'];

function isStringRecord(value: unknown): value is Record<string, string> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every((item) => typeof item === 'string')
  );
}

function compileChecked(id: string, field: string, source: string): void {
  try {
    compileRegexWithUnicodeFallback(source, 'g');
  } catch {
    throw new Error(`lexicon 항목 ${id}의 ${field} 정규식이 잘못됐다`);
  }
}

export function validateLexiconEntry(raw: unknown): LexiconEntry {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new Error('lexicon 항목이 객체가 아니다');
  }
  const entry = raw as Record<string, unknown>;
  const id = typeof entry.id === 'string' && entry.id !== '' ? entry.id : '(id 없음)';
  const fail = (field: string): never => {
    throw new Error(`lexicon 항목 ${id}의 ${field}가 잘못됐다`);
  };
  if (typeof entry.id !== 'string' || entry.id === '') fail('id');
  if (typeof entry.headword !== 'string' || entry.headword === '') fail('headword');
  if (typeof entry.tier !== 'string' || !LEXICON_TIERS.includes(entry.tier)) fail('tier');
  if (typeof entry.regex !== 'string' || entry.regex === '') fail('regex');
  compileChecked(id, 'regex', entry.regex as string);
  if (entry.regex_exclude !== null && typeof entry.regex_exclude !== 'string') fail('regex_exclude');
  if (typeof entry.regex_exclude === 'string') {
    if (entry.regex_exclude === '') fail('regex_exclude');
    compileChecked(id, 'regex_exclude', entry.regex_exclude);
  }
  if (!isStringRecord(entry.change_when)) fail('change_when');
  if (!isStringRecord(entry.keep_when)) fail('keep_when');
  if (!isStringRecord(entry.how)) fail('how');
  if (
    !Array.isArray(entry.skip_genres) ||
    entry.skip_genres.some((genre) => typeof genre !== 'string' || !(GENRES as readonly string[]).includes(genre))
  ) {
    fail('skip_genres');
  }
  if (typeof entry.restore !== 'boolean') fail('restore');
  if (typeof entry.test_positive !== 'string' || entry.test_positive === '') fail('test_positive');
  if (entry.test_negative !== null && typeof entry.test_negative !== 'string') fail('test_negative');
  return entry as unknown as LexiconEntry;
}

export function parseLexiconEntries(raw: unknown): LexiconEntry[] {
  if (typeof raw !== 'object' || raw === null || !('entries' in raw) || !Array.isArray(raw.entries)) {
    throw new Error('lexicon entries가 배열이 아니다');
  }
  return raw.entries.map((entry: unknown) => validateLexiconEntry(entry));
}

export const lexiconEntries: LexiconEntry[] = parseLexiconEntries(lexicon);

export function loadLexiconRules(entries: readonly unknown[] = lexiconEntries): Rule[] {
  return entries.map((e) => new LexiconRuleAdapter(validateLexiconEntry(e)).toRule());
}
