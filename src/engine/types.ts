export type Severity = 'S1' | 'S2' | 'S3';
export type LexiconTier = 'change' | 'conditional' | 'strong';
export type Genre = '보고서' | '논문' | '일반' | '메일';
export const GENRES: Genre[] = ['보고서', '논문', '일반', '메일'];

export interface MatchRange {
  start: number;
  end: number;
}

export interface Rule {
  id: string;
  source: 'lexicon' | 'pattern' | 'custom';
  name: string;
  severity?: Severity;
  tier?: LexiconTier;
  prescription: Partial<Record<Genre, string>>;
  changeWhen?: Partial<Record<Genre, string>>;
  keepWhen?: Partial<Record<Genre, string>>;
  skipGenres: Genre[];
  restore: boolean;
  find(text: string): MatchRange[];
}

export interface Span extends MatchRange {
  ruleId: string;
  source: Rule['source'];
  name: string;
  text: string;
  severity?: Severity;
  tier?: LexiconTier;
  weight: number;
  prescription: string;
  changeWhen?: string;
  keepWhen?: string;
}

export interface SentenceRange {
  first: number;
  last: number;
}

export interface DocumentWarning {
  id: string;
  name: string;
  value: number;
  message: string;
  sentenceRange?: SentenceRange;
}
