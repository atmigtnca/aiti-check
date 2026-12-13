export interface ProtectedFacts {
  numbers: string[];
  quotes: string[];
  terms: string[];
}

export const FACT_LIMITS = {
  numbers: 24,
  quotes: 6,
  terms: 12,
} as const;

const QUOTE_BODIES: readonly RegExp[] = [
  /"([^"\n]{1,80})"/g,
  /“([^”\n]{1,80})”/g,
  /‘([^’\n]{1,80})’/g,
  /「([^」\n]{1,80})」/g,
  /『([^』\n]{1,80})』/g,
];

const NUMBER_UNITS = [
  '%포인트',
  '%p',
  '%',
  '퍼센트',
  '포인트',
  '억\\s?원',
  '만\\s?원',
  '억\\s?달러',
  '만\\s?달러',
  '개',
  '명',
  '곳',
  '원',
  '달러',
  '억',
  '만',
  '천',
  '년',
  '개월',
  '월',
  '일',
  '시',
  '분',
  '초',
  '시간',
  '주',
  '회',
  '번',
  '배',
  '위',
  '점',
  '가지',
  '차',
  '살',
  '세',
  '학년',
  'kg',
  'km',
  'cm',
  'mm',
  '킬로',
  '미터',
  '그램',
  '톤',
  '℃',
  '도',
].join('|');

const KOREAN_COUNTERS = [
  '%포인트',
  '%p',
  '%',
  '퍼센트',
  '포인트',
  '원',
  '달러',
  '명',
  '사람',
  '개',
  '곳',
  '년',
  '개월',
  '월',
  '일',
  '시',
  '분',
  '초',
  '시간',
  '주',
  '회',
  '번',
  '배',
  '위',
  '점',
  '가지',
  '살',
  '세',
  '학년',
  '킬로',
  '미터',
  '그램',
].join('|');

const FACT_TAIL =
  '(?=$|[\\s,.)!?;:…]|(?:입니다|이다|이며|이고|이었다|이었고|였고|였다|었다|으로|에서|이상|이하|정도|만큼|가량|씩|밖에|로|이|가|은|는|을|를|만|에|의|와|과|도|다|요)(?![가-힣]))';

const SINO_DIGIT = '[일이삼사오육칠팔구]';
const SCALE_DIGIT = '[십백천만억조]';
const SINO_NUMERAL = `${SINO_DIGIT}?\\s?(?:${SCALE_DIGIT}\\s?)+${SINO_DIGIT}?(?:\\s?[십백천])?`;
const NATIVE_NUMERAL = '(?:한|두|세|네|다섯|여섯|일곱|여덟|아홉|열\\s?[한두세]?)';
const KOREAN_RUN = `(?:${SINO_NUMERAL}|${NATIVE_NUMERAL}|${SINO_DIGIT})(?:\\s?(?:${SINO_DIGIT}|${SCALE_DIGIT}|[한두세네다섯여섯일곱여덟아홉열]))*`;
const SPELLED_NUMBER = `(?<![가-힣])(?:${KOREAN_RUN}\\s?(?:${KOREAN_COUNTERS})${FACT_TAIL}|${SINO_NUMERAL}[만억조]?${FACT_TAIL}|절반${FACT_TAIL})`;
const FRACTION_NUMBER = `(?:\\d+\\s*/\\s*\\d+|\\d+분의\\s?\\d+)(?:\\s?(?:${NUMBER_UNITS}))?`;
const RANGED_NUMBER = `(?:±\\s?)?\\d+(?:[.,]\\d+)*(?:\\s*[~–]\\s*\\d+(?:[.,]\\d+)*)?(?:\\s?(?:${NUMBER_UNITS}))?`;

const NUMBER = new RegExp(`${FRACTION_NUMBER}|${RANGED_NUMBER}|${SPELLED_NUMBER}`, 'g');

const TERM = /[A-Za-z][A-Za-z0-9+#._-]*/g;

const mask = (text: string, ranges: readonly { start: number; end: number }[]): string => {
  if (ranges.length === 0) return text;
  const chars = text.split('');
  for (const range of ranges) {
    for (let at = range.start; at < range.end; at++) chars[at] = ' ';
  }
  return chars.join('');
};

const pushUnique = (values: string[], value: string): void => {
  if (!values.includes(value)) values.push(value);
};

const quoteRanges = (text: string): { values: string[]; ranges: { start: number; end: number }[] } => {
  const values: string[] = [];
  const ranges: { start: number; end: number }[] = [];
  const found = QUOTE_BODIES.flatMap((pattern) => {
    const hits: { start: number; end: number; value: string }[] = [];
    for (const match of text.matchAll(pattern)) {
      const start = match.index ?? 0;
      hits.push({ start, end: start + match[0].length, value: match[0] });
    }
    return hits;
  }).sort((left, right) => left.start - right.start);
  for (const hit of found) {
    if (ranges.some((range) => hit.start < range.end && range.start < hit.end)) continue;
    pushUnique(values, hit.value);
    ranges.push({ start: hit.start, end: hit.end });
  }
  return { values, ranges };
};

export function protectedFacts(text: string): ProtectedFacts {
  const quoted = quoteRanges(text);
  const afterQuotes = mask(text, quoted.ranges);
  const terms: string[] = [];
  const termRanges: { start: number; end: number }[] = [];
  for (const match of afterQuotes.matchAll(TERM)) {
    const value = match[0];
    if (value.length < 2 || value.length > 24) continue;
    if (!/[A-Z\d]/.test(value)) continue;
    const start = match.index ?? 0;
    pushUnique(terms, value);
    termRanges.push({ start, end: start + value.length });
  }
  const numbers: string[] = [];
  for (const match of mask(afterQuotes, termRanges).matchAll(NUMBER)) {
    const value = match[0].trim();
    if (/^\d$/.test(value) || value.startsWith('이번')) continue;
    pushUnique(numbers, value);
  }
  return { numbers, quotes: quoted.values, terms };
}

export function hasProtectedFacts(facts: ProtectedFacts): boolean {
  return facts.numbers.length > 0 || facts.quotes.length > 0 || facts.terms.length > 0;
}

const factLine = (label: string, values: readonly string[], limit: number): string => {
  const shown = values.slice(0, limit);
  const extra = values.length - shown.length;
  const tail = extra > 0 ? ` 외 ${extra}개` : '';
  return `- ${label}: ${shown.join(', ')}${tail}`;
};

export function protectedFactLines(text: string, subject = '원문의'): string[] {
  const facts = protectedFacts(text);
  const lines: string[] = [];
  if (facts.numbers.length > 0) lines.push(factLine(`${subject} 수치·날짜`, facts.numbers, FACT_LIMITS.numbers));
  if (facts.quotes.length > 0) lines.push(factLine(`${subject} 인용`, facts.quotes, FACT_LIMITS.quotes));
  if (facts.terms.length > 0) lines.push(factLine(`${subject} 영문 표기`, facts.terms, FACT_LIMITS.terms));
  return lines;
}
