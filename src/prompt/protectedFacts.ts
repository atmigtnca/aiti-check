export interface ProtectedFacts {
  numbers: string[];
  quotes: string[];
  terms: string[];
  contacts: string[];
}

export const FACT_LIMITS = {
  numbers: 24,
  quotes: 6,
  terms: 12,
  contacts: 6,
} as const;

const QUOTE_BODIES: readonly RegExp[] = [
  /"([^"\n]{1,80})"/g,
  /“([^”\n]{1,80})”/g,
  /‘([^’\n]{1,80})’/g,
  /「([^」\n]{1,80})」/g,
  /『([^』\n]{1,80})』/g,
];

const NUMBER_UNITS = [
  '세제곱미터',
  '세제곱센티미터',
  '세제곱밀리미터',
  '제곱킬로미터',
  '제곱센티미터',
  '제곱밀리미터',
  '제곱미터',
  '킬로그램',
  '밀리그램',
  '킬로리터',
  '밀리리터',
  '데시리터',
  '킬로바이트',
  '메가바이트',
  '기가바이트',
  '테라바이트',
  '페타바이트',
  '인치',
  '피트',
  '야드',
  '마일',
  '해리',
  '온스',
  '파운드',
  'million',
  'billion',
  'trillion',
  'thousand',
  '%포인트',
  '%p',
  '억\\s?원',
  '만\\s?원',
  '조\\s?원',
  '억\\s?달러',
  '만\\s?달러',
  '조\\s?달러',
  '퍼센트',
  '%',
  '포인트',
  '개월',
  '시간',
  '센티미터',
  '밀리미터',
  '킬로미터',
  '킬로',
  '미터',
  '그램',
  '리터',
  '학년',
  '가지',
  '톤',
  '년',
  '월',
  '일',
  '시',
  '분',
  '초',
  '주',
  '회',
  '번',
  '배',
  '위',
  '점',
  '차',
  '살',
  '세',
  '원',
  '달러',
  '개',
  '명',
  '곳',
  '억',
  '만',
  '천',
  '조',
  '백',
  '십',
  'kg',
  'km',
  'cm',
  'mm',
  '℃',
  '°C',
  '°F',
  'm²',
  'm³',
  'km²',
  'cm²',
  '도',
].join('|');

const KOREAN_COUNTERS = [
  '킬로그램',
  '밀리그램',
  '킬로리터',
  '밀리리터',
  '킬로바이트',
  '메가바이트',
  '기가바이트',
  '테라바이트',
  '제곱킬로미터',
  '제곱미터',
  '인치',
  '피트',
  '야드',
  '마일',
  '%포인트',
  '%p',
  '퍼센트',
  '%',
  '포인트',
  '개월',
  '시간',
  '원',
  '달러',
  '명',
  '사람',
  '개',
  '곳',
  '년',
  '월',
  '일',
  '시',
  '분',
  '초',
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
  '킬로미터',
  '센티미터',
  '밀리미터',
  '킬로그램',
  '리터',
  '킬로',
  '미터',
  '그램',
  '도',
].join('|');

const FACT_TAIL =
  '(?=$|[\\s,.)!?;:…]|(?:입니다|이다|이며|이고|이었다|이었고|였고|였다|었다|으로|에서|이상|이하|정도|만큼|가량|씩|밖에|로|이|가|은|는|을|를|만|에|의|와|과|도|다|요)(?![가-힣]))';

const SINO_DIGIT = '[일이삼사오육칠팔구]';
const SCALE_DIGIT = '[십백천만억조]';
const SINO_NUMERAL = `${SINO_DIGIT}?\\s?(?:${SCALE_DIGIT}\\s?)+${SINO_DIGIT}?(?:\\s?[십백천])?`;
const NATIVE_NUMERAL = '(?:한|두|세|네|다섯|여섯|일곱|여덟|아홉|열\\s?[한두세]?)';
const KOREAN_RUN = `(?:${SINO_NUMERAL}|${NATIVE_NUMERAL}|${SINO_DIGIT})(?:\\s?(?:${SINO_DIGIT}|${SCALE_DIGIT}|[한두세네다섯여섯일곱여덟아홉열]))*`;
const SPELLED_SIGN = '(?:영하|영상|마이너스)\\s?';
const SPELLED_NUMBER = `(?<![가-힣])(?:${SPELLED_SIGN}${KOREAN_RUN}\\s?(?:${KOREAN_COUNTERS})${FACT_TAIL}|${KOREAN_RUN}\\s?(?:${KOREAN_COUNTERS})${FACT_TAIL}|${SINO_NUMERAL}[만억조]?${FACT_TAIL}|절반${FACT_TAIL})`;
const SPELLED_FRACTION = `[일이삼사오육칠팔구]\\s?분의\\s?[일이삼사오육칠팔구]`;
const NUMBER_SIGN = `(?:±\\s?|−\\s?|(?<![\\dA-Za-z가-힣])-(?=\\d)|영상\\s?|영하\\s?|마이너스\\s?|[₩$€¥£]\\s?)`;
const FRACTION_NUMBER = `(?:${NUMBER_SIGN})?(?:${SPELLED_FRACTION}|\\d+\\s*/\\s*\\d+|\\d+분의\\s?\\d+)(?:\\s?(?:${NUMBER_UNITS}))?`;
const COMPOUND_SCALE = `(?:${NUMBER_SIGN})?\\d+(?:[.,]\\d+)*\\s?(?:조|억|만)(?:\\s?\\d+(?:[.,]\\d+)*(?:천|백|십)?\\s?(?:조|억|만)?)+(?:\\s?(?:${NUMBER_UNITS}))?`;
const HYPHEN_RANGE = `\\d+(?:[.,]\\d+)*\\s?-\\s?\\d+(?:[.,]\\d+)*(?:\\s?(?:${NUMBER_UNITS}))`;
const DIGIT_CHAIN = `(?<!\\d)\\d+(?:-\\d+){2,}(?:\\s?(?:${NUMBER_UNITS}))?`;
const RATIO_NUMBER = `\\d+\\s?:\\s?\\d+`;
const RANGED_NUMBER = `(?<!\\d)(?:${NUMBER_SIGN})?\\d+(?:[.,]\\d+)*(?:\\s*[~–]\\s?(?:${NUMBER_SIGN})?\\d+(?:[.,]\\d+)*)?(?:\\s?(?:${NUMBER_UNITS}))?`;
const FOREIGN_CURRENCY = new RegExp(
  `(?<![A-Za-z0-9])(?:(?:US|HK|A)\\$|USD|EUR|JPY|GBP|CNY|KRW|AUD|CAD)\\s?\\d+(?:[.,]\\d+)*(?:\\s?(?:${NUMBER_UNITS}))?`,
  'g',
);

const NUMBER = new RegExp(`${COMPOUND_SCALE}|${FRACTION_NUMBER}|${DIGIT_CHAIN}|${HYPHEN_RANGE}|${RATIO_NUMBER}|${RANGED_NUMBER}|${SPELLED_NUMBER}`, 'g');

const TERM = /[A-Za-z][A-Za-z0-9+#._-]*/g;

const URL_CHARS = "[A-Za-z0-9\\-._~:/?#\\[\\]@!$&'()*+,;=%]";
const CONTACT_PATTERNS: readonly RegExp[] = [
  new RegExp(`https?://${URL_CHARS}+`, 'g'),
  new RegExp(`www\\.[A-Za-z0-9-]+(?:\\.[A-Za-z0-9-]+)+${URL_CHARS}*`, 'g'),
  /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g,
  /(?:\+\d{1,3}-\d{2,3}-|0\d{1,3}-)\d{3,4}-\d{4}/g,
  /\+\d{1,3}\s\d{2,3}-\d{3,4}-\d{4}/g,
  /0\d{1,3}\s\d{3,4}\s\d{4}/g,
  /[가-힣A-Za-z]+(?:대로|로)\s?\d{1,5}(?:-\d{1,5})?(?:번지)?(?!\s?(?:개|명|사람|시간|분|초|일|년|월|시|번(?!지)|회|배|가지|곳|위|차|세|살|원|달러|학년|박|개월|킬로미터|센티미터|밀리미터|리터|킬로그램|킬로|미터|그램|퍼센트|%|점))/g,
];

const SPELLED_MINUTES = `(?:${SINO_NUMERAL}|${NATIVE_NUMERAL}|${SINO_DIGIT})\\s?분(?:\\s?(?:\\d{1,2}\\s?초|${SINO_NUMERAL}\\s?초))?`;
const CLOCK_MINUTES = `(?:\\d{1,2}\\s?분(?:\\s?\\d{1,2}\\s?초)?|${SPELLED_MINUTES}|반${FACT_TAIL})`;
const HOUR_TAIL = `(?:\\s?${CLOCK_MINUTES})?`;
const MERIDIEM_TIME = `(?:오전|오후|아침|저녁|밤|새벽)\\s?\\d{1,2}\\s?시(?![간])${HOUR_TAIL}`;
const MERIDIEM_SPELLED_TIME = `(?:오전|오후|아침|저녁|밤|새벽)\\s?${NATIVE_NUMERAL}\\s?시(?![간])${HOUR_TAIL}`;
const PLAIN_CLOCK = `(?<!\\d)\\d{1,2}\\s?시(?![간])${HOUR_TAIL}`;
const SPELLED_CLOCK = `(?<![가-힣])${NATIVE_NUMERAL}\\s?시(?![간])${HOUR_TAIL}`;
const SPELLED_DURATION = `(?<![가-힣])(?:\\d+|${NATIVE_NUMERAL})\\s?시간(?:\\s?(?:\\d{1,2}\\s?분(?:\\s?\\d{1,2}\\s?초)?|${SPELLED_MINUTES}|반${FACT_TAIL}))?`;
const DURATION_CHAIN = `(?<!\\d)(?:\\d+\\s?(?:년|개월|주|일|시간|분|초)\\s?)+(?:반${FACT_TAIL}|간${FACT_TAIL})?(?!\\s?의\\s?\\d)`;
const CLOCK_TIME = '\\d{1,2}:\\d{2}(?::\\d{2})?';
const ISO_DATE = '(?:\\d{4}-\\d{1,2}-\\d{1,2}|\\d{4}/\\d{1,2}/\\d{1,2}|\\d{4}\\.\\s?\\d{1,2}\\.\\s?\\d{1,2})';
const KOREAN_DATE = '(?:\\d{4}\\s?년\\s?\\d{1,2}\\s?월\\s?\\d{1,2}\\s?일|\\d{1,2}\\s?월\\s?\\d{1,2}\\s?일)';
const NAMED_SPELLED_CLOCK = `(?<![가-힣])(?:${NATIVE_NUMERAL}|${SINO_NUMERAL})\\s?시(?![간])${HOUR_TAIL}`;
const NAMED_CLOCK = `(?:(?:자정|정오)\\s?(?:${PLAIN_CLOCK}|${NAMED_SPELLED_CLOCK})|자정|정오)`;
const CLOCK_TOKEN = `(?:${NAMED_CLOCK}|${MERIDIEM_TIME}|${MERIDIEM_SPELLED_TIME}|${PLAIN_CLOCK}|${SPELLED_CLOCK}|${CLOCK_TIME})`;
const YEAR_MONTH = `\\d{4}\\s?년\\s?\\d{1,2}\\s?월`;
const DATE_TOKEN = `(?:(?:${ISO_DATE}|${KOREAN_DATE}|${YEAR_MONTH})(?:\\s?${CLOCK_TOKEN})?)`;
const SHORT_DAY_TIME = `\\d{1,2}\\s?일(?:\\s?${CLOCK_TOKEN})?`;
const RANGE_ENDPOINT = `(?:${DATE_TOKEN}|${SHORT_DAY_TIME}|${YEAR_MONTH}|\\d{4}\\s?년|${CLOCK_TOKEN})`;
const DATE_OR_CLOCK_RANGE = `${RANGE_ENDPOINT}\\s?부터\\s?${RANGE_ENDPOINT}\\s?까지`;
const DATE_TIME = new RegExp(
  `${DATE_OR_CLOCK_RANGE}|${HYPHEN_RANGE}|(?:${ISO_DATE}|${KOREAN_DATE}|${YEAR_MONTH})(?:\\s?${CLOCK_TOKEN})?|${DIGIT_CHAIN}|${CLOCK_TOKEN}|${SPELLED_DURATION}|${DURATION_CHAIN}`,
  'g',
);

interface FactHit {
  start: number;
  value: string;
}

const trimContact = (value: string): string => {
  let end = value.length;
  while (end > 0 && '.,;:!?'.includes(value[end - 1])) end -= 1;
  while (end > 0 && value[end - 1] === ')') {
    const shown = value.slice(0, end);
    const opens = shown.split('(').length - 1;
    const closes = shown.split(')').length - 1;
    if (closes <= opens) break;
    end -= 1;
  }
  return value.slice(0, end);
};

const collectMatches = (text: string, pattern: RegExp, clean: (value: string) => string = (value) => value.trim()): FactHit[] => {
  const hits: FactHit[] = [];
  for (const match of text.matchAll(pattern)) {
    const value = clean(match[0]);
    if (value) hits.push({ start: match.index ?? 0, value });
  }
  return hits;
};

const expandFullwidth = (text: string): string =>
  text.replace(/[！-～\u3000]/g, (char) =>
    char === '\u3000' ? ' ' : String.fromCharCode(char.charCodeAt(0) - 0xfee0),
  );

const collectOriginalFacts = (
  text: string,
  pattern: RegExp,
  clean: (value: string) => string = (value) => value.trim(),
): FactHit[] =>
  collectMatches(expandFullwidth(text), pattern, clean).map((hit) => ({
    start: hit.start,
    value: text.slice(hit.start, hit.start + hit.value.length),
  }));

const uniqueInOrder = (hits: readonly FactHit[]): FactHit[] => {
  const seen = new Set<string>();
  let coveredEnd = -1;
  return [...hits]
    .sort((left, right) => left.start - right.start)
    .filter((hit) => {
      if (hit.start < coveredEnd || seen.has(hit.value)) return false;
      seen.add(hit.value);
      coveredEnd = hit.start + hit.value.length;
      return true;
    });
};

const hitRanges = (hits: readonly FactHit[]): { start: number; end: number }[] =>
  hits.map((hit) => ({ start: hit.start, end: hit.start + hit.value.length }));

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
  const contactHits = uniqueInOrder(
    CONTACT_PATTERNS.flatMap((pattern) => collectOriginalFacts(afterQuotes, pattern, trimContact)),
  );
  const afterContacts = mask(afterQuotes, hitRanges(contactHits));
  const dateHits = uniqueInOrder(collectOriginalFacts(afterContacts, DATE_TIME));
  const afterDates = mask(afterContacts, hitRanges(dateHits));
  const currencyHits = uniqueInOrder(collectOriginalFacts(afterDates, FOREIGN_CURRENCY));
  const afterCurrencies = mask(afterDates, hitRanges(currencyHits));
  const terms: string[] = [];
  const termRanges: { start: number; end: number }[] = [];
  for (const match of expandFullwidth(afterCurrencies).matchAll(TERM)) {
    const expandedValue = match[0];
    if (expandedValue.length < 2 || expandedValue.length > 24) continue;
    if (!/[A-Z\d]/.test(expandedValue)) continue;
    const start = match.index ?? 0;
    const value = afterCurrencies.slice(start, start + expandedValue.length);
    pushUnique(terms, value);
    termRanges.push({ start, end: start + expandedValue.length });
  }
  const numberHits = collectOriginalFacts(mask(afterCurrencies, termRanges), NUMBER).filter(
    (hit) =>
      !/^[0-9０-９십백천만억조]$/.test(hit.value) &&
      !hit.value.startsWith('이번') &&
      !hit.value.endsWith('사회') &&
      hit.value !== '만점' &&
      hit.value !== '일도',
  );
  const numbers = uniqueInOrder([...dateHits, ...currencyHits, ...numberHits]).map((hit) => hit.value);
  return { numbers, quotes: quoted.values, terms, contacts: contactHits.map((hit) => hit.value) };
}

interface FactKind {
  label: string;
  values: readonly string[];
  limit: number;
}

const factKindsOf = (facts: ProtectedFacts): FactKind[] => [
  { label: '수치·날짜', values: facts.numbers, limit: FACT_LIMITS.numbers },
  { label: '인용', values: facts.quotes, limit: FACT_LIMITS.quotes },
  { label: '영문 표기', values: facts.terms, limit: FACT_LIMITS.terms },
  { label: '연락처·주소', values: facts.contacts, limit: FACT_LIMITS.contacts },
];

const presentFactKinds = (text: string): FactKind[] => factKindsOf(protectedFacts(text)).filter((kind) => kind.values.length > 0);

export function protectedFactKindLabels(text: string): string[] {
  return presentFactKinds(text).map((kind) => kind.label);
}

const factLine = (label: string, values: readonly string[], limit: number): string => {
  const shown = values.slice(0, limit);
  const extra = values.length - shown.length;
  const tail = extra > 0 ? ` 외 ${extra}개` : '';
  return `- ${label}: ${shown.join(', ')}${tail}`;
};

export function protectedFactLines(text: string, subject = '원문의'): string[] {
  return presentFactKinds(text).map((kind) => factLine(`${subject} ${kind.label}`, kind.values, kind.limit));
}
