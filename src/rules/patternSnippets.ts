export interface PatternSnippet {
  readonly label: string;
  readonly text: string;
  readonly hint: string;
}

export const PATTERN_SNIPPETS: readonly PatternSnippet[] = [
  { label: '숫자', text: '[0-9]+', hint: '숫자가 한 자리 이상 이어지는 곳' },
  { label: '괄호', text: '\\([^)]*\\)', hint: '괄호와 그 안의 말' },
  { label: '조사', text: '(은|는|이|가|을|를)', hint: '조사 하나' },
  { label: '한글 낱말', text: '[가-힣]+', hint: '한글 낱말' },
  { label: '문장 부호', text: '[.!?]', hint: '마침표·느낌표·물음표' },
];

export interface PatternInsertion {
  readonly pattern: string;
  readonly caret: number;
}

export function insertPatternSnippet(value: string, snippet: string, start: number, end: number): PatternInsertion {
  const from = Math.max(0, Math.min(start, value.length));
  const to = Math.max(from, Math.min(end, value.length));
  return {
    pattern: value.slice(0, from) + snippet + value.slice(to),
    caret: from + snippet.length,
  };
}
