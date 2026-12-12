import lexicon from '../../../third_party/im-not-ai/lexicon.json';
import type { Genre, LexiconTier, MatchRange, Rule } from '../types';
import { compileRegex } from './regex';

/** 원본 lexicon.json 항목의 모양. */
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

/** 정당 용법 제외 창: 매치 앞뒤 12자. 원본 측정 코드와 같은 규약. */
export const EXCLUDE_WINDOW = 12;

/** 긴 글은 창으로 나눠 찾는다. 겹침은 어휘 매치가 창 경계를 넘을 때를 덮는다. */
export const FIND_CHUNK = 1024;
export const FIND_OVERLAP = 320;

/** Adapter: 원본 lexicon 항목을 내부 Rule로 바꾼다. */
export class LexiconRuleAdapter {
  constructor(private readonly entry: LexiconEntry) {}

  toRule(): Rule {
    const e = this.entry;
    const rx = compileRegex(e.regex, 'g');
    const ex = e.regex_exclude ? compileRegex(e.regex_exclude) : null;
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
        const out: MatchRange[] = [];
        for (const range of findRanges(rx, text)) {
          if (ex) {
            const win = text.slice(Math.max(0, range.start - EXCLUDE_WINDOW), range.end + EXCLUDE_WINDOW);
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

/** 한 창 안에서 코어 구간에 시작하는 매치만 고른다. 창 끝에서 잘린 매치는 표시해 둔다. */
function scanWindow(rx: RegExp, text: string, windowStart: number, windowEnd: number, coreStart: number, coreEnd: number): WindowScan[] {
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

/**
 * 긴 글은 코어 창 + 앞뒤 겹침으로 나눠 정규식을 돈다.
 * `^`/룩비하인드는 앞 겹침이, `$`는 창 끝 재확인이 맡는다.
 */
function findRanges(rx: RegExp, text: string): MatchRange[] {
  if (text.length <= FIND_CHUNK + FIND_OVERLAP) {
    return [...text.matchAll(rx)].map((m) => ({ start: m.index, end: m.index + m[0].length }));
  }
  const found = new Map<string, MatchRange>();
  for (let core = 0; core < text.length; core += FIND_CHUNK) {
    const coreEnd = Math.min(text.length, core + FIND_CHUNK);
    const windowStart = Math.max(0, core - FIND_OVERLAP);
    const windowEnd = Math.min(text.length, coreEnd + FIND_OVERLAP);
    const scanned = scanWindow(rx, text, windowStart, windowEnd, core, coreEnd);
    for (const match of scanned) {
      if (match.end === windowEnd && windowEnd < text.length) {
        const widerEnd = Math.min(text.length, coreEnd + FIND_OVERLAP * 2);
        const retried = scanWindow(rx, text, windowStart, widerEnd, core, coreEnd).find((next) => next.start === match.start);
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
