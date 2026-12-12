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
        for (const m of text.matchAll(rx)) {
          const start = m.index;
          const end = start + m[0].length;
          if (end === start) continue;
          if (ex) {
            const win = text.slice(Math.max(0, start - EXCLUDE_WINDOW), end + EXCLUDE_WINDOW);
            if (ex.test(win)) continue;
          }
          out.push({ start, end });
        }
        return out;
      },
    };
  }
}

export const lexiconEntries = (lexicon as { entries: LexiconEntry[] }).entries;

export function loadLexiconRules(entries: LexiconEntry[] = lexiconEntries): Rule[] {
  return entries.map((e) => new LexiconRuleAdapter(e).toRule());
}
