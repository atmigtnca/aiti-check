import lexicon from '../../../third_party/im-not-ai/lexicon.json';
import type { Genre, LexiconTier, MatchRange, Rule } from '../types';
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

export class LexiconRuleAdapter {
  constructor(private readonly entry: LexiconEntry) {}

  toRule(): Rule {
    const e = this.entry;
    const rx = compileRegexWithUnicodeFallback(e.regex, 'g');
    const ex = e.regex_exclude ? compileRegexWithUnicodeFallback(e.regex_exclude) : null;
    const filter = literalFilter(e.regex);
    return {
      id: e.id,
      source: 'lexicon',
      name: e.headword,
      tier: e.tier as LexiconTier,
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
        return out;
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
    return [...text.matchAll(rx)].map((m) => ({ start: m.index, end: m.index + m[0].length }));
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

export const lexiconEntries = (lexicon as { entries: LexiconEntry[] }).entries;

export function loadLexiconRules(entries: LexiconEntry[] = lexiconEntries): Rule[] {
  return entries.map((e) => new LexiconRuleAdapter(e).toRule());
}
