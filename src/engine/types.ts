export type Severity = 'S1' | 'S2' | 'S3';
export type LexiconTier = 'change' | 'conditional';
export type Genre = '보고서' | '논문' | '일반' | '메일';
export const GENRES: Genre[] = ['보고서', '논문', '일반', '메일'];

/** 원문 안의 한 위치에서 찾은 매치. */
export interface MatchRange {
  start: number;
  end: number;
}

/** 탐지기가 쓰는 내부 규칙 표현. 원본 데이터는 어댑터가 이 모양으로 바꾼다. */
export interface Rule {
  id: string;
  source: 'lexicon' | 'pattern';
  name: string;
  severity?: Severity;
  tier?: LexiconTier;
  /** 장르 키별 처방. 키가 없으면 "일반"을 쓴다. */
  prescription: Partial<Record<Genre, string>>;
  changeWhen?: Partial<Record<Genre, string>>;
  keepWhen?: Partial<Record<Genre, string>>;
  skipGenres: Genre[];
  restore: boolean;
  find(text: string): MatchRange[];
}

/** 걸린 구간. 위치는 위생 처리를 마친 글 기준. */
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

export interface DocumentWarning {
  id: string;
  name: string;
  value: number;
  message: string;
}
