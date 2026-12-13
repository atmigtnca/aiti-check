import { intersectHidden, scanMarkup } from '../engine/markdown';
import { type AnalysisResult, analyze } from '../engine/pipeline';
import { lexiconEntries, LexiconRuleAdapter } from '../engine/rules/lexiconAdapter';
import type { DocumentWarning, Genre, Rule, Span } from '../engine/types';

export const CHANGE_WARN = 0.3;
export const CHANGE_OVER = 0.5;
export const EXACT_CHANGE_CELL_LIMIT = 16_000_000;

export interface RuleDelta {
  ruleId: string;
  name: string;
  before: number;
  after: number;
}

export interface MeaningChange {
  kind: '숫자' | '인용' | '말투' | '부정' | '시간' | '방향' | '계절';
  original: string;
  sentence?: { index: number; before: string; after: string | null };
}

export interface WarningDelta {
  id: string;
  name: string;
  before: number;
  after: number;
}

export interface Comparison {
  before: AnalysisResult;
  after: AnalysisResult;
  reduced: RuleDelta[];
  added: RuleDelta[];
  scoreDelta: number;
  changeRate: number;
  changeRateEstimated: boolean;
  changeLevel: '정상' | '경고' | '과윤문';
  meaningChanges: MeaningChange[];
  warningDeltas: WarningDelta[];
  newRestoreTells: { ruleId: string; name: string; text: string }[];
  improved: boolean;
}

interface EqualEnds {
  xStart: number;
  xEnd: number;
  yStart: number;
  yEnd: number;
}

function trimCommonEnds(x: string[], y: string[]): EqualEnds {
  let xStart = 0;
  while (xStart < x.length && xStart < y.length && x[xStart] === y[xStart]) xStart++;
  let xEnd = x.length;
  let yEnd = y.length;
  while (xEnd > xStart && yEnd > xStart && x[xEnd - 1] === y[yEnd - 1]) {
    xEnd--;
    yEnd--;
  }
  return { xStart, xEnd, yStart: xStart, yEnd };
}

function rowDpDistance(x: string[], y: string[], ends: EqualEnds): number {
  const width = ends.yEnd - ends.yStart;
  let prev = new Uint32Array(width + 1);
  let cur = new Uint32Array(width + 1);
  for (let j = 0; j <= width; j++) prev[j] = j;
  for (let i = 1; i <= ends.xEnd - ends.xStart; i++) {
    cur[0] = i;
    const xi = x[ends.xStart + i - 1];
    for (let j = 1; j <= width; j++) {
      const cost = xi === y[ends.yStart + j - 1] ? 0 : 1;
      const deletion = prev[j] + 1;
      const insertion = cur[j - 1] + 1;
      const substitution = prev[j - 1] + cost;
      cur[j] = deletion < insertion ? (deletion < substitution ? deletion : substitution) : insertion < substitution ? insertion : substitution;
    }
    const swap = prev;
    prev = cur;
    cur = swap;
  }
  return prev[width];
}

export function editDistance(a: string, b: string): number {
  const x = [...a];
  const y = [...b];
  return rowDpDistance(x, y, trimCommonEnds(x, y));
}

function bigramOverlapChangeRate(x: string[], y: string[], ends: EqualEnds): number {
  const counts = new Map<string, number>();
  let before = 0;
  for (let i = ends.xStart; i + 1 < ends.xEnd; i++) {
    const pair = x[i] + x[i + 1];
    counts.set(pair, (counts.get(pair) ?? 0) + 1);
    before++;
  }
  let after = 0;
  let shared = 0;
  for (let i = ends.yStart; i + 1 < ends.yEnd; i++) {
    const pair = y[i] + y[i + 1];
    after++;
    const left = counts.get(pair) ?? 0;
    if (left > 0) {
      shared++;
      counts.set(pair, left - 1);
    }
  }
  if (before + after === 0) return x[ends.xStart] === y[ends.yStart] ? 0 : 1;
  return 1 - (2 * shared) / (before + after);
}

export interface ChangeRate {
  rate: number;
  estimated: boolean;
}

export function measureChangeRate(a: string, b: string): ChangeRate {
  const x = [...a];
  const y = [...b];
  const length = Math.max(x.length, y.length);
  if (length === 0) return { rate: 0, estimated: false };
  const ends = trimCommonEnds(x, y);
  const xLength = ends.xEnd - ends.xStart;
  const yLength = ends.yEnd - ends.yStart;
  if (xLength * yLength > EXACT_CHANGE_CELL_LIMIT) {
    const middle = bigramOverlapChangeRate(x, y, ends);
    const rate = (middle * Math.max(xLength, yLength)) / length;
    return { rate: Math.round(Math.min(1, rate) * 1000) / 1000, estimated: true };
  }
  return { rate: Math.round((rowDpDistance(x, y, ends) / length) * 1000) / 1000, estimated: false };
}

export function changeRate(a: string, b: string): number {
  return measureChangeRate(a, b).rate;
}

const NUMBER = /\d+(?:[.,]\d+)*/g;
const GROUPED_NUMBER = /^\d{1,3}(?:,\d{3})+$/;
const KOREAN_DIGIT_VALUES: Record<string, number> = {
  일: 1,
  이: 2,
  삼: 3,
  사: 4,
  오: 5,
  육: 6,
  칠: 7,
  팔: 8,
  구: 9,
};
const KOREAN_SMALL_UNITS: Record<string, number> = {
  십: 10,
  백: 100,
  천: 1000,
};
const KOREAN_BIG_UNITS: Record<string, number> = {
  만: 10000,
  억: 100000000,
  조: 1000000000000,
};
const NATIVE_NUMBER_VALUES: Record<string, number> = {
  한: 1,
  두: 2,
  세: 3,
  네: 4,
  다섯: 5,
  여섯: 6,
  일곱: 7,
  여덟: 8,
  아홉: 9,
  열: 10,
  스물: 20,
  스무: 20,
  서른: 30,
};
const NUMBER_COUNTER = '(?:퍼센트|배|명|사람|원|개|번|년|월|일|가지|대|권|마리|살|세|톤|층|켤레|%)';
const NATIVE_NUMBER = new RegExp(
  `(?<![가-힣])(?:열(?:한|두|세|네|다섯|여섯|일곱|여덟|아홉)?|한|두|세|네|다섯|여섯|일곱|여덟|아홉|스물|스무|서른)(?=\\s?${NUMBER_COUNTER})`,
  'g',
);
const SINO_NUMBER = new RegExp(`(?<![가-힣])[일이삼사오육칠팔구십백천만억조]+(?=\\s?${NUMBER_COUNTER})`, 'g');

function parseKoreanNumber(value: string): number | null {
  if (value in NATIVE_NUMBER_VALUES) return NATIVE_NUMBER_VALUES[value];
  if (value.startsWith('열') && value.length > 1) {
    const rest = value.slice(1);
    if (rest in NATIVE_NUMBER_VALUES && NATIVE_NUMBER_VALUES[rest] < 10) return 10 + NATIVE_NUMBER_VALUES[rest];
  }
  let total = 0;
  let section = 0;
  let digit = 0;
  let seen = false;
  for (const char of value) {
    if (char in KOREAN_DIGIT_VALUES) {
      section += KOREAN_DIGIT_VALUES[char];
      digit = KOREAN_DIGIT_VALUES[char];
      seen = true;
      continue;
    }
    if (char in KOREAN_SMALL_UNITS) {
      const smallUnit = KOREAN_SMALL_UNITS[char];
      section += digit === 0 ? smallUnit : digit * (smallUnit - 1);
      digit = 0;
      seen = true;
      continue;
    }
    if (char in KOREAN_BIG_UNITS) {
      const bigUnit = KOREAN_BIG_UNITS[char];
      total += section === 0 ? bigUnit : section * bigUnit;
      section = 0;
      digit = 0;
      seen = true;
      continue;
    }
    return null;
  }
  const result = total + section;
  return seen && result > 0 ? result : null;
}

function canonicalNumber(value: string): string {
  const scaled = /^(\d+(?:[.,]\d+)*)(만|억|조)$/.exec(value);
  if (scaled !== null) {
    const scaledValue = Number(scaled[1].replace(/,/g, '')) * KOREAN_BIG_UNITS[scaled[2]];
    return Number.isInteger(scaledValue) ? String(scaledValue) : String(Math.round(scaledValue * 1000) / 1000);
  }
  const korean = parseKoreanNumber(value);
  if (korean !== null) return String(korean);
  const [whole, ...fraction] = value.split('.');
  const grouped = GROUPED_NUMBER.test(whole) ? whole.replace(/,/g, '') : whole;
  return [grouped, ...fraction].join('.');
}
const QUOTED = /"([^"\n]+)"|“([^”\n]+)”|‘([^’\n]+)’|「([^」\n]+)」|『([^』\n]+)』/g;
const HONORIFIC_ENDING = /(?:습니다|입니다|합니다|됩니다|니다|세요|해요|예요|이에요|어요|아요|죠|네요|지요)$/;
const PLAIN_ENDING = /[가-힣]다$/;

function speechLevelOf(text: string): '존댓말' | '반말' | '섞임' {
  let honorific = 0;
  let plain = 0;
  for (const raw of text.split(/[.?!\n]+/)) {
    const body = raw.trim().replace(/["'”’)\]]+$/g, '').trim();
    if (body === '') continue;
    if (HONORIFIC_ENDING.test(body)) honorific++;
    else if (PLAIN_ENDING.test(body)) plain++;
  }
  if (honorific >= 1 && plain === 0) return '존댓말';
  if (plain >= 1 && honorific === 0) return '반말';
  return '섞임';
}

const NEGATION_CUE = /(?<!못지)않|못(?!\s*지\s*않|생|\s*된\s+(?:말|짓|사람|행동)|\s*할\s+짓|\s*(?:하게|되게)\s*(?:굴|대하|대했|말하|말했|응대|행동하|행동했|대접하|대접했))|아니|없(?!애|앴|앤|어졌|어지|어진|어져)/g;

function negationCueCount(text: string): number {
  return (text.replace(QUOTED, ' ').match(NEGATION_CUE) ?? []).length;
}

function bigrams(text: string): Set<string> {
  const compact = text.replace(/[^\p{L}\p{N}]/gu, '');
  const grams = new Set<string>();
  for (let i = 0; i + 1 < compact.length; i += 1) grams.add(compact.slice(i, i + 2));
  return grams;
}

function textSimilarity(a: string, b: string): number {
  const left = bigrams(a);
  const right = bigrams(b);
  if (left.size === 0 || right.size === 0) return 0;
  let shared = 0;
  for (const gram of left) if (right.has(gram)) shared += 1;
  return shared / Math.max(left.size, right.size);
}

const SENTENCE_SPLIT = /(?<=[.!?])\s+/;

interface AntonymSet {
  readonly up: RegExp;
  readonly down: RegExp;
  readonly upLabel: string;
  readonly downLabel: string;
}

const ANTONYM_SETS: readonly AntonymSet[] = [
  {
    up: /늘었|늘어|늘리|늘고|늘어난|증가|확대|상승|올랐|올라|오르/,
    down: /줄었|줄어|줄이|줄고|줄어든|감소|축소|하락|내렸|내려|내리/,
    upLabel: '늘었다',
    downLabel: '줄었다',
  },
  {
    up: /높았|높아|높은|높다|높이|최대|최고/,
    down: /낮았|낮아|낮은|낮다|낮추|최소|최저/,
    upLabel: '높았다',
    downLabel: '낮았다',
  },
  {
    up: /빠르|빨랐|빨라|빠른/,
    down: /느리|느렸|느려|느린/,
    upLabel: '빠르다',
    downLabel: '느리다',
  },
  {
    up: /좋아졌|좋아지|개선|향상/,
    down: /나빠졌|나빠지|악화|퇴보/,
    upLabel: '좋아졌다',
    downLabel: '나빠졌다',
  },
  {
    up: /커졌|커지|커진|벌어졌|벌어지|벌어진/,
    down: /작아졌|작아지|작아진|좁혀졌|좁혀지|좁혀진/,
    upLabel: '커졌다',
    downLabel: '작아졌다',
  },
  {
    up: /앞섰|앞서|앞선/,
    down: /뒤처|뒤떨어/,
    upLabel: '앞서다',
    downLabel: '뒤처지다',
  },
  {
    up: /시작했|시작됐|시작된|시작되|시작하|시작한|시작할|시작해/,
    down: /끝났|끝난|끝나|끝냈|끝낼|끝내/,
    upLabel: '시작됐다',
    downLabel: '끝났다',
  },
  {
    up: /성공했|성공하|성공한/,
    down: /실패했|실패하|실패한/,
    upLabel: '성공했다',
    downLabel: '실패했다',
  },
  {
    up: /(?<!불)합격했|(?<!불)합격하|(?<!불)합격한/,
    down: /탈락했|탈락하|탈락한|불합격/,
    upLabel: '합격했다',
    downLabel: '탈락했다',
  },
  {
    up: /이겼|이기(?!(?:적|주의))|승리했|승리하|승리한/,
    down: /졌|져서|패배했|패배하|패배한/,
    upLabel: '이겼다',
    downLabel: '졌다',
  },
  {
    up: /열렸|열리|열어|열린/,
    down: /닫혔|닫히|닫아|닫힌/,
    upLabel: '열렸다',
    downLabel: '닫혔다',
  },
  {
    up: /승인됐|승인되|승인했|승인하|승인된/,
    down: /거절됐|거절되|거절했|거절하|거절된|반려됐|반려되|반려된|반려했/,
    upLabel: '승인됐다',
    downLabel: '거절됐다',
  },
  {
    up: /많아졌|많아지|많아진|많았|많아|많은|많다|많고|많던/,
    down: /적어졌|적어지|적어진|적었|적은|적다|적고|적던/,
    upLabel: '많아졌다',
    downLabel: '적어졌다',
  },
  {
    up: /길어졌|길어지|길어진|길었|길어|길다|길고|길게|길던/,
    down: /짧아졌|짧아지|짧아진|짧았|짧아|짧은|짧다|짧고|짧게|짧던/,
    upLabel: '길어졌다',
    downLabel: '짧아졌다',
  },
  {
    up: /강해졌|강해지|강해진|강했|강해|강한|강하다|강고|강던/,
    down: /약해졌|약해지|약해진|약했|약해|약한|약하다|약고|약던/,
    upLabel: '강해졌다',
    downLabel: '약해졌다',
  },
  {
    up: /넓어졌|넓어지|넓어진|넓었|넓어|넓은|넓다|넓고|넓던|넓히|넓혀/,
    down: /좁아졌|좁아지|좁아진|좁았|좁아|좁은|좁다|좁고|좁던|좁히|좁혀/,
    upLabel: '넓어졌다',
    downLabel: '좁아졌다',
  },
  {
    up: /가벼워졌|가벼워지|가벼워진|가벼웠|가벼워|가벼운|가볍다|가볍고|가볍게|가볍던/,
    down: /무거워졌|무거워지|무거워진|무거웠|무거워|무거운|무겁다|무겁고|무겁게|무겁던/,
    upLabel: '가벼워졌다',
    downLabel: '무거워졌다',
  },
  {
    up: /깊어졌|깊어지|깊어진|깊었|깊어|깊은|깊다|깊고|깊던/,
    down: /얕아졌|얕아지|얕아진|얕았|얕아|얕은|얕다|얕고|얕던/,
    upLabel: '깊어졌다',
    downLabel: '얕아졌다',
  },
  {
    up: /가까워졌|가까워지|가까워진|가까웠|가까워|가까운|가깝다|가깝고|가깝던/,
    down: /멀어졌|멀어지|멀어진|멀었|멀어|멀다|멀고|멀던/,
    upLabel: '가까워졌다',
    downLabel: '멀어졌다',
  },
  {
    up: /남았|남아|남은|생겼|생겨|있었/,
    down: /없어졌|없어지|없어진|사라졌|사라지|사라진|잃었|잃어/,
    upLabel: '남았다',
    downLabel: '사라졌다',
  },
  {
    up: /얻었|얻어|얻은|얻고|얻다|얻을|얻는|얻게/,
    down: /잃었|잃어|잃은|잃고|잃다|잃을|잃는|잃게/,
    upLabel: '얻었다',
    downLabel: '잃었다',
  },
  {
    up: /더워졌|더워지|더워진|더웠|더운|덥다|덥고|덥던/,
    down: /추워졌|추워지|추워진|추웠|추운|춥다|춥고|춥던/,
    upLabel: '더워졌다',
    downLabel: '추워졌다',
  },
  {
    up: /밝아졌|밝아지|밝아진|밝았|밝아|밝은|밝다|밝고|밝던/,
    down: /어두워졌|어두워지|어두워진|어두웠|어두워|어두운|어둡다|어둡고|어둡던/,
    upLabel: '밝아졌다',
    downLabel: '어두워졌다',
  },
  {
    up: /쉬워졌|쉬워지|쉬워진|쉬웠|쉬운|쉽다|쉽고|쉽던/,
    down: /어려워졌|어려워지|어려워진|어려웠|어려운|어렵다|어렵고|어렵던/,
    upLabel: '쉬워졌다',
    downLabel: '어려워졌다',
  },
];

const ANTONYM_SIMILARITY = 0.5;
const ANTONYM_MIN_GRAMS = 4;
const ANTONYM_SKELETON_SIMILARITY = 0.5;
const SHIFT_SIMILARITY = 0.7;
const SHIFT_EVIDENCE_SIMILARITY = 0.4;
const SHIFT_SKELETON_RAW_MINIMUM = 0.2;
const SHIFT_WINDOW = 16;
const PAIR_SEARCH_BUDGET = 60000;

function containmentOf(left: Set<string>, right: Set<string>): number {
  const shorter = Math.min(left.size, right.size);
  if (shorter < ANTONYM_MIN_GRAMS) return 0;
  let shared = 0;
  for (const gram of left) if (right.has(gram)) shared += 1;
  return shared / shorter;
}

interface SentenceMatch {
  beforeIndex: number;
  afterIndex: number;
  before: string;
  after: string;
  score: number;
}

function carriesPolarityChange(before: string, after: string): boolean {
  return antonymFlipOf(before, after) !== null || negationCueCount(before) !== negationCueCount(after);
}

interface AntonymFlip {
  readonly set: AntonymSet;
  readonly label: string;
}

function antonymFlipOf(before: string, after: string): AntonymFlip | null {
  for (const set of ANTONYM_SETS) {
    const beforeUp = set.up.test(before);
    const beforeDown = set.down.test(before);
    const afterUp = set.up.test(after);
    const afterDown = set.down.test(after);
    if (beforeUp && !beforeDown && afterDown && !afterUp) return { set, label: `${set.upLabel} → ${set.downLabel}` };
    if (beforeDown && !beforeUp && afterUp && !afterDown) return { set, label: `${set.downLabel} → ${set.upLabel}` };
  }
  return null;
}

function skeletonContainment(before: string, after: string, set: AntonymSet): number {
  const blank = (text: string): Set<string> =>
    bigrams(matchable(text.replace(new RegExp(set.up.source, 'g'), '').replace(new RegExp(set.down.source, 'g'), '')));
  const left = blank(before);
  const right = blank(after);
  const shorter = Math.min(left.size, right.size);
  if (shorter === 0) return 0;
  let shared = 0;
  for (const gram of left) if (right.has(gram)) shared += 1;
  return shared / shorter;
}

function antonymCueMask(text: string): bigint {
  let mask = 0n;
  ANTONYM_SETS.forEach((set, index) => {
    if (set.up.test(text)) mask |= 1n << BigInt(index);
    if (set.down.test(text)) mask |= 1n << BigInt(index + ANTONYM_SETS.length);
  });
  return mask;
}

function antonymCueFlipSet(leftMask: bigint, rightMask: bigint): AntonymSet | null {
  for (let index = 0; index < ANTONYM_SETS.length; index++) {
    const leftUp = (leftMask & (1n << BigInt(index))) !== 0n;
    const leftDown = (leftMask & (1n << BigInt(index + ANTONYM_SETS.length))) !== 0n;
    const rightUp = (rightMask & (1n << BigInt(index))) !== 0n;
    const rightDown = (rightMask & (1n << BigInt(index + ANTONYM_SETS.length))) !== 0n;
    if ((leftUp && !leftDown && rightDown && !rightUp) || (leftDown && !leftUp && rightUp && !rightDown)) {
      return ANTONYM_SETS[index];
    }
  }
  return null;
}

const MATCH_NUMBERS = /\d+/g;

function matchable(text: string): string {
  return text.replace(QUOTED, (match) => ' '.repeat(match.length)).replace(MATCH_NUMBERS, ' ');
}

function matchSentences(left: readonly string[], right: readonly string[]): SentenceMatch[] {
  const leftGrams = left.map((sentence) => bigrams(matchable(sentence)));
  const rightGrams = right.map((sentence) => bigrams(matchable(sentence)));
  const matches: SentenceMatch[] = [];
  const settledLeft = new Uint8Array(left.length);
  const settledRight = new Uint8Array(right.length);
  const rightByText = new Map<string, number[]>();
  right.forEach((sentence, index) => {
    const bucket = rightByText.get(sentence);
    if (bucket) bucket.push(index);
    else rightByText.set(sentence, [index]);
  });
  const rightHeads = new Map<string, number>();
  for (let i = 0; i < left.length; i++) {
    const bucket = rightByText.get(left[i]);
    if (!bucket) continue;
    const head = rightHeads.get(left[i]) ?? 0;
    const j = bucket[head];
    if (j === undefined) continue;
    rightHeads.set(left[i], head + 1);
    settledLeft[i] = 1;
    settledRight[j] = 1;
    matches.push({ beforeIndex: i, afterIndex: j, before: left[i], after: right[j], score: 1 });
  }
  const searchWindow = Math.min(
    Math.max(left.length, right.length),
    Math.max(SHIFT_WINDOW, Math.floor(PAIR_SEARCH_BUDGET / (2 * Math.max(1, left.length)))),
  );
  for (let i = 0; i < left.length && i < right.length; i++) {
    if (settledLeft[i]) continue;
    const score = containmentOf(leftGrams[i], rightGrams[i]);
    matches.push({ beforeIndex: i, afterIndex: i, before: left[i], after: right[i], score });
    if (score >= ANTONYM_SIMILARITY && !settledRight[i]) {
      settledLeft[i] = 1;
      settledRight[i] = 1;
    }
  }
  const leftCueMasks = left.map(antonymCueMask);
  const rightCueMasks = right.map(antonymCueMask);
  const candidates: { i: number; j: number; score: number; distance: number }[] = [];
  for (let i = 0; i < left.length; i++) {
    if (settledLeft[i]) continue;
    const from = Math.max(0, i - searchWindow);
    const to = Math.min(right.length - 1, i + searchWindow);
    for (let j = from; j <= to; j++) {
      if (j === i || settledRight[j]) continue;
      const score = containmentOf(leftGrams[i], rightGrams[j]);
      if (score >= SHIFT_SIMILARITY || (score >= SHIFT_EVIDENCE_SIMILARITY && carriesPolarityChange(left[i], right[j]))) {
        candidates.push({ i, j, score, distance: Math.abs(i - j) });
      } else if (score >= SHIFT_SKELETON_RAW_MINIMUM) {
        const set = antonymCueFlipSet(leftCueMasks[i], rightCueMasks[j]);
        if (set !== null) {
          const skeleton = skeletonContainment(left[i], right[j], set);
          if (skeleton >= ANTONYM_SKELETON_SIMILARITY) {
            candidates.push({ i, j, score: skeleton, distance: Math.abs(i - j) });
          }
        }
      }
    }
  }
  candidates.sort((a, b) => b.score - a.score || a.distance - b.distance || a.i - b.i || a.j - b.j);
  const shiftedLeft = new Uint8Array(left.length);
  const shiftedRight = new Uint8Array(right.length);
  for (const candidate of candidates) {
    if (shiftedLeft[candidate.i] || shiftedRight[candidate.j]) continue;
    shiftedLeft[candidate.i] = 1;
    shiftedRight[candidate.j] = 1;
    matches.push({
      beforeIndex: candidate.i,
      afterIndex: candidate.j,
      before: left[candidate.i],
      after: right[candidate.j],
      score: candidate.score,
    });
  }
  matches.sort((a, b) => b.score - a.score || a.beforeIndex - b.beforeIndex || a.afterIndex - b.afterIndex);
  return matches;
}

function antonymFlips(matches: readonly SentenceMatch[]): { label: string; match: SentenceMatch }[] {
  const chosen = new Map<number, SentenceMatch>();
  for (const match of matches) {
    if (!chosen.has(match.beforeIndex)) chosen.set(match.beforeIndex, match);
  }
  const found: { label: string; match: SentenceMatch }[] = [];
  for (const match of chosen.values()) {
    const flip = antonymFlipOf(match.before, match.after);
    if (flip === null) continue;
    if (match.score < ANTONYM_SIMILARITY && skeletonContainment(match.before, match.after, flip.set) < ANTONYM_SKELETON_SIMILARITY) continue;
    found.push({ label: flip.label, match });
  }
  return found.sort((a, b) => a.match.beforeIndex - b.match.beforeIndex || a.match.afterIndex - b.match.afterIndex);
}

const TRAILING_PARTICLES = /[지하가이를도은는들을에로]$/;

function cueStems(text: string): string[] {
  const plain = text.replace(QUOTED, ' ');
  return [...plain.matchAll(new RegExp(NEGATION_CUE.source, 'g'))].map((match) => {
    let head = plain.slice(Math.max(0, match.index! - 8), match.index).replace(/\s/g, '');
    head = head.replace(TRAILING_PARTICLES, '').replace(TRAILING_PARTICLES, '').replace(TRAILING_PARTICLES, '');
    return head.slice(-2);
  });
}

const INVERTED_PAIR_SIMILARITY = 0.6;
const INVERTED_SKELETON_SIMILARITY = 0.5;

function cueSkeletonContainment(before: string, after: string): number {
  const blank = (text: string): Set<string> =>
    bigrams(text.replace(QUOTED, ' ').replace(new RegExp(NEGATION_CUE.source, 'g'), ' '));
  const left = blank(before);
  const right = blank(after);
  const shorter = Math.min(left.size, right.size);
  if (shorter === 0) return 0;
  let shared = 0;
  for (const gram of left) if (right.has(gram)) shared += 1;
  return shared / shorter;
}

function invertedPairs(matches: readonly SentenceMatch[]): SentenceMatch[] {
  const found: SentenceMatch[] = [];
  const seen = new Set<string>();
  for (const match of matches) {
    const before = negationCueCount(match.before);
    const after = negationCueCount(match.after);
    if (before === after) continue;
    const key = `${match.beforeIndex}:${match.afterIndex}`;
    if (seen.has(key)) continue;
    const leftStems = cueStems(match.before);
    const rightStems = cueStems(match.after);
    const similar = textSimilarity(match.before, match.after) >= INVERTED_PAIR_SIMILARITY ||
      cueSkeletonContainment(match.before, match.after) >= INVERTED_SKELETON_SIMILARITY ||
      leftStems.some((stem) => stem.length === 2 && match.after.includes(stem)) ||
      rightStems.some((stem) => stem.length === 2 && match.before.includes(stem));
    if (!similar) continue;
    seen.add(key);
    found.push(match);
  }
  return found;
}

const NUMBER_UNIT =
  /^\s?(%포인트|%p|퍼센트|%|포인트|킬로그램|킬로|미터|그램|시간|개월|학년|달러|원|명|사람|개|곳|대|건|회|번|배|위|점|차|년|월|일|시|분|초|주|톤|kg|km|cm|mm|℃|도)(?=$|[\s,.)!?;:…]|(?:입니다|이다|이며|이고|이었다|이었고|였고|였다|었다|으로|에서|부터|까지|이상|이하|정도|만큼|가량|씩|밖에|나|이나|이|가|은|는|을|를|만|에|의|와|과|도|다|요|로)(?![가-힣]))/;

function numbersInProse(text: string): { raw: string; unit: string | null }[] {
  const masked = text.replace(QUOTED, (match) => ' '.repeat(match.length));
  const hidden = scanMarkup(masked).hidden;
  const found: { index: number; text: string; end: number }[] = [];
  const digitSpans: { start: number; end: number }[] = [];
  for (const match of masked.matchAll(NUMBER)) {
    const start = match.index ?? 0;
    if (intersectHidden(hidden, start, start + match[0].length)) continue;
    const unit = /^\s?(만|억|조)/.exec(masked.slice(start + match[0].length));
    const text = unit ? match[0] + unit[1] : match[0];
    const end = start + text.length;
    digitSpans.push({ start, end });
    found.push({ index: start, text, end });
  }
  for (const pattern of [NATIVE_NUMBER, SINO_NUMBER]) {
    for (const match of masked.matchAll(pattern)) {
      const start = match.index ?? 0;
      const end = start + match[0].length;
      if (intersectHidden(hidden, start, end)) continue;
      if (digitSpans.some((span) => start < span.end && end > span.start)) continue;
      if (pattern === SINO_NUMBER && parseKoreanNumber(match[0]) === null) continue;
      found.push({ index: start, text: match[0], end });
    }
  }
  found.sort((a, b) => a.index - b.index);
  return found.map((entry) => ({ raw: entry.text, unit: NUMBER_UNIT.exec(masked.slice(entry.end))?.[1] ?? null }));
}

const TIME_WORDS =
  /(?<![가-힣])(?:월요일|화요일|수요일|목요일|금요일|토요일|일요일|오전|오후|아침|저녁|밤|새벽|어제|그제|오늘|내일|모레|글피)/g;

const DIRECTION_WORDS =
  /(?<![가-힣])(?:동북쪽|서북쪽|동남쪽|서남쪽|북동쪽|북서쪽|남동쪽|남서쪽|동쪽|서쪽|남쪽|북쪽|왼쪽|오른쪽|위쪽|아래쪽|앞쪽|뒤쪽|좌측|우측|상단|하단|(?:동|서|남|북)(?=으로|에))/g;

const SEASON_WORDS =
  /(?<![가-힣])(?:초봄|초여름|초가을|초겨울|늦봄|늦여름|늦가을|늦겨울|한여름|한겨울|봄철|여름철|가을철|겨울철|봄|여름|가을|겨울)/g;

function maskedWords(text: string, pattern: RegExp): string[] {
  const masked = text.replace(QUOTED, (match) => ' '.repeat(match.length));
  const hidden = scanMarkup(masked).hidden;
  const found: string[] = [];
  for (const match of masked.matchAll(pattern)) {
    const start = match.index ?? 0;
    if (intersectHidden(hidden, start, start + match[0].length)) continue;
    found.push(match[0]);
  }
  return found;
}

interface MeaningFinding {
  kind: MeaningChange['kind'];
  original: string;
  beforeIndex: number | null;
  afterIndex: number | null;
}

function splitSentences(text: string): string[] {
  return text.split(SENTENCE_SPLIT).filter((sentence) => sentence !== '');
}

function quotesOf(text: string): string[] {
  return [...text.matchAll(QUOTED)].map((m) => m.slice(1).find((g) => g !== undefined)!);
}

const MEANING_PAIR_SIMILARITY = 0.5;

function pairSimilarity(before: string, after: string): number {
  const left = bigrams(matchable(before));
  const right = bigrams(matchable(after));
  const shorter = Math.min(left.size, right.size);
  if (shorter === 0) return 0;
  let shared = 0;
  for (const gram of left) if (right.has(gram)) shared += 1;
  return shared / shorter;
}

function meaningFindings(
  beforeText: string,
  afterText: string,
  left: readonly string[],
  right: readonly string[],
): MeaningFinding[] {
  const out: MeaningFinding[] = [];
  const matches = matchSentences(left, right);
  const bestPair = new Map<number, SentenceMatch>();
  for (const match of matches) if (!bestPair.has(match.beforeIndex)) bestPair.set(match.beforeIndex, match);
  const pairAfter = (at: number | null): number | null => {
    if (at === null) return null;
    const pair = bestPair.get(at);
    if (pair === undefined) return null;
    return pairSimilarity(pair.before, pair.after) >= MEANING_PAIR_SIMILARITY ? pair.afterIndex : null;
  };
  const pairedAfter = new Set<number>();
  const partnerOfAfter = new Map<number, number>();
  for (const pair of bestPair.values()) {
    if (!partnerOfAfter.has(pair.afterIndex)) partnerOfAfter.set(pair.afterIndex, pair.beforeIndex);
    if (pairSimilarity(pair.before, pair.after) >= MEANING_PAIR_SIMILARITY) pairedAfter.add(pair.afterIndex);
  }
  const allAfterIndices = right.map((_, at) => at);
  const looseAfterIndices = allAfterIndices.filter((at) => !pairedAfter.has(at));
  const remainingNumbers = right.map((sentence) =>
    numbersInProse(sentence).map(({ raw, unit }) => ({ raw, unit, canonical: canonicalNumber(raw) })),
  );
  const takeNumber = (canonical: string, targets: readonly number[]): { unit: string | null } | null => {
    for (const target of targets) {
      const entries = remainingNumbers[target];
      const index = entries.findIndex((entry) => entry.canonical === canonical);
      if (index >= 0) {
        const [entry] = entries.splice(index, 1);
        return entry;
      }
    }
    return null;
  };
  const numberLeftoverByAfter = new Map<number, number>();
  for (let at = 0; at < left.length; at += 1) {
    const numbers = numbersInProse(left[at]);
    if (numbers.length === 0) continue;
    const pair = bestPair.get(at);
    const paired = pair !== undefined && pairSimilarity(pair.before, pair.after) >= MEANING_PAIR_SIMILARITY;
    for (const { raw, unit } of numbers) {
      const canonical = canonicalNumber(raw);
      let matchedUnit: string | null | undefined;
      let matched = false;
      if (paired) {
        const inPair = takeNumber(canonical, [pair!.afterIndex]);
        if (inPair !== null) {
          matched = true;
          matchedUnit = inPair.unit;
        } else {
          matched = takeNumber(canonical, looseAfterIndices) !== null;
        }
      } else {
        matched = takeNumber(canonical, allAfterIndices) !== null;
      }
      if (!matched) {
        out.push({ kind: '숫자', original: raw, beforeIndex: at, afterIndex: paired ? pair.afterIndex : null });
        if (pair !== undefined) numberLeftoverByAfter.set(pair.afterIndex, (numberLeftoverByAfter.get(pair.afterIndex) ?? 0) + 1);
        continue;
      }
      if (matchedUnit !== undefined && unit !== null && matchedUnit !== null && unit !== matchedUnit) {
        out.push({ kind: '숫자', original: raw + unit, beforeIndex: at, afterIndex: pair!.afterIndex });
      }
    }
  }
  for (let at = 0; at < right.length; at += 1) {
    if (!pairedAfter.has(at)) continue;
    const entries = remainingNumbers[at].slice(numberLeftoverByAfter.get(at) ?? 0);
    const partner = partnerOfAfter.get(at);
    for (const entry of entries) {
      out.push({
        kind: '숫자',
        original: entry.raw,
        beforeIndex: pairedAfter.has(at) && partner !== undefined ? partner : null,
        afterIndex: at,
      });
    }
  }
  const remainingQuotes = right.map((sentence) => [...quotesOf(sentence)]);
  const pairedQuoteAfter = new Set<number>();
  const quotePairOf = new Map<number, number>();
  for (const pair of bestPair.values()) {
    if (pairSimilarity(pair.before, pair.after) < MEANING_PAIR_SIMILARITY) continue;
    if (quotePairOf.has(pair.beforeIndex)) continue;
    quotePairOf.set(pair.beforeIndex, pair.afterIndex);
    pairedQuoteAfter.add(pair.afterIndex);
  }
  const looseQuoteIndices = allAfterIndices.filter((at) => !pairedQuoteAfter.has(at));
  const takeQuote = (inner: string, targets: readonly number[]): boolean => {
    for (const target of targets) {
      const entries = remainingQuotes[target];
      const index = entries.indexOf(inner);
      if (index >= 0) {
        entries.splice(index, 1);
        return true;
      }
    }
    return false;
  };
  const quoteLeftoverByAfter = new Map<number, number>();
  for (let at = 0; at < left.length; at += 1) {
    const quotes = quotesOf(left[at]);
    if (quotes.length === 0) continue;
    const pairIndex = quotePairOf.get(at);
    for (const inner of quotes) {
      const matched =
        pairIndex === undefined
          ? takeQuote(inner, allAfterIndices)
          : takeQuote(inner, [pairIndex]) || takeQuote(inner, looseQuoteIndices);
      if (matched) continue;
      out.push({ kind: '인용', original: inner, beforeIndex: at, afterIndex: pairIndex ?? null });
      const partnerAfter = bestPair.get(at)?.afterIndex;
      if (partnerAfter !== undefined) quoteLeftoverByAfter.set(partnerAfter, (quoteLeftoverByAfter.get(partnerAfter) ?? 0) + 1);
    }
  }
  for (let at = 0; at < right.length; at += 1) {
    if (!pairedQuoteAfter.has(at)) continue;
    const entries = remainingQuotes[at].slice(quoteLeftoverByAfter.get(at) ?? 0);
    const partner = partnerOfAfter.get(at);
    for (const inner of entries) {
      out.push({
        kind: '인용',
        original: inner,
        beforeIndex: pairedQuoteAfter.has(at) && partner !== undefined ? partner : null,
        afterIndex: at,
      });
    }
  }
  const matchPairedWords = (pattern: RegExp, kind: MeaningChange['kind']): void => {
    const remaining = right.map((sentence) => [...maskedWords(sentence, pattern)]);
    const pairOf = new Map<number, number>();
    const pairedAfter = new Set<number>();
    const partnerOfAfter = new Map<number, number>();
    for (const pair of bestPair.values()) {
      if (!partnerOfAfter.has(pair.afterIndex)) partnerOfAfter.set(pair.afterIndex, pair.beforeIndex);
      if (pairSimilarity(pair.before, pair.after) < MEANING_PAIR_SIMILARITY) continue;
      if (pairOf.has(pair.beforeIndex)) continue;
      pairOf.set(pair.beforeIndex, pair.afterIndex);
      pairedAfter.add(pair.afterIndex);
    }
    const allIndices = right.map((_, at) => at);
    const looseIndices = allIndices.filter((at) => !pairedAfter.has(at));
    const take = (word: string, targets: readonly number[]): boolean => {
      for (const target of targets) {
        const entries = remaining[target];
        const index = entries.indexOf(word);
        if (index >= 0) {
          entries.splice(index, 1);
          return true;
        }
      }
      return false;
    };
    const leftoverByAfter = new Map<number, number>();
    for (let at = 0; at < left.length; at += 1) {
      const words = maskedWords(left[at], pattern);
      if (words.length === 0) continue;
      const pairIndex = pairOf.get(at);
      for (const word of words) {
        const matched =
          pairIndex === undefined ? take(word, allIndices) : take(word, [pairIndex]) || take(word, looseIndices);
        if (matched) continue;
        out.push({ kind, original: word, beforeIndex: at, afterIndex: pairIndex ?? null });
        const partnerAfter = bestPair.get(at)?.afterIndex;
        if (partnerAfter !== undefined) leftoverByAfter.set(partnerAfter, (leftoverByAfter.get(partnerAfter) ?? 0) + 1);
      }
    }
    for (let at = 0; at < right.length; at += 1) {
      if (!pairedAfter.has(at)) continue;
      const entries = remaining[at].slice(leftoverByAfter.get(at) ?? 0);
      const partner = partnerOfAfter.get(at);
      for (const word of entries) {
        out.push({ kind, original: word, beforeIndex: partner ?? null, afterIndex: at });
      }
    }
  };
  matchPairedWords(TIME_WORDS, '시간');
  matchPairedWords(DIRECTION_WORDS, '방향');
  matchPairedWords(SEASON_WORDS, '계절');
  const beforeLevel = speechLevelOf(beforeText);
  const afterLevel = speechLevelOf(afterText);
  if (beforeLevel !== '섞임' && afterLevel !== '섞임' && beforeLevel !== afterLevel) {
    out.push({ kind: '말투', original: `${beforeLevel} → ${afterLevel}`, beforeIndex: null, afterIndex: null });
  }
  for (const pair of invertedPairs(matches)) {
    out.push({
      kind: '부정',
      original: `${negationCueCount(pair.before)}곳 → ${negationCueCount(pair.after)}곳`,
      beforeIndex: pair.beforeIndex,
      afterIndex: pair.afterIndex,
    });
  }
  for (const flip of antonymFlips(matches)) {
    out.push({
      kind: '부정',
      original: flip.label,
      beforeIndex: flip.match.beforeIndex,
      afterIndex: flip.match.afterIndex,
    });
  }
  return out;
}

function meaningChangeOf(
  finding: MeaningFinding,
  left: readonly { index: number; text: string }[],
  right: readonly { index: number; text: string }[],
): MeaningChange {
  if (finding.beforeIndex === null) return { kind: finding.kind, original: finding.original };
  const target = left[finding.beforeIndex];
  if (target === undefined) return { kind: finding.kind, original: finding.original };
  return {
    kind: finding.kind,
    original: finding.original,
    sentence: {
      index: target.index,
      before: target.text,
      after: finding.afterIndex === null ? null : (right[finding.afterIndex]?.text ?? null),
    },
  };
}

export function detectMeaningLoss(before: string, after: string): MeaningChange[] {
  return meaningFindings(before, after, splitSentences(before), splitSentences(after)).map(({ kind, original }) => ({
    kind,
    original,
  }));
}

const restoreRules: Rule[] = lexiconEntries.filter((e) => e.restore).map((e) => new LexiconRuleAdapter(e).toRule());

export function newRestoreTells(before: string, after: string): Comparison['newRestoreTells'] {
  return restoreRules.flatMap((rule) => {
    if (rule.find(before).length) return [];
    return rule.find(after).map((m) => ({ ruleId: rule.id, name: rule.name, text: after.slice(m.start, m.end) }));
  });
}

export function warningDeltas(before: DocumentWarning[], after: DocumentWarning[]): WarningDelta[] {
  const deltas = new Map<string, WarningDelta>();
  for (const warning of before) deltas.set(warning.id, { id: warning.id, name: warning.name, before: warning.value, after: 0 });
  for (const warning of after) {
    const previous = deltas.get(warning.id);
    if (previous) previous.after = warning.value;
    else deltas.set(warning.id, { id: warning.id, name: warning.name, before: 0, after: warning.value });
  }
  return [...deltas.values()].filter((delta) => delta.before !== delta.after).sort((a, b) => b.before - a.before || a.id.localeCompare(b.id));
}

function countByRule(spans: Span[]): Map<string, { name: string; n: number }> {
  const m = new Map<string, { name: string; n: number }>();
  for (const s of spans) m.set(s.ruleId, { name: s.name, n: (m.get(s.ruleId)?.n ?? 0) + 1 });
  return m;
}

export function compare(
  beforeText: string,
  afterText: string,
  genre: Genre = '일반',
  rules: readonly Rule[] = [],
): Comparison {
  const before = analyze(beforeText, genre, undefined, rules);
  const after = analyze(afterText, genre, undefined, rules);
  const b = countByRule(before.spans);
  const a = countByRule(after.spans);
  const ids = new Set([...b.keys(), ...a.keys()]);
  const deltas: RuleDelta[] = [...ids].map((id) => ({
    ruleId: id,
    name: (b.get(id) ?? a.get(id))!.name,
    before: b.get(id)?.n ?? 0,
    after: a.get(id)?.n ?? 0,
  }));
  const rateInfo = measureChangeRate(before.text, after.text);
  const rate = rateInfo.rate;
  const leftSentences = before.doc.sentences();
  const rightSentences = after.doc.sentences();
  const findings = meaningFindings(
    before.text,
    after.text,
    leftSentences.map((sentence) => sentence.text),
    rightSentences.map((sentence) => sentence.text),
  );
  const changes = findings.map((finding) => meaningChangeOf(finding, leftSentences, rightSentences));
  const tells = newRestoreTells(before.text, after.text);
  const scoreDelta = Math.round((after.score.per100 - before.score.per100) * 100) / 100;
  const warningDelta = after.warnings.length - before.warnings.length;
  const hitsDelta = after.spans.length - before.spans.length;
  return {
    before,
    after,
    reduced: deltas.filter((d) => d.after < d.before),
    added: deltas.filter((d) => d.after > d.before),
    scoreDelta,
    changeRate: rate,
    changeRateEstimated: rateInfo.estimated,
    changeLevel: rate > CHANGE_OVER ? '과윤문' : rate > CHANGE_WARN ? '경고' : '정상',
    meaningChanges: changes,
    warningDeltas: warningDeltas(before.warnings, after.warnings),
    newRestoreTells: tells,
    improved:
      changes.length === 0 &&
      (scoreDelta < 0 || (scoreDelta === 0 && warningDelta < 0 && hitsDelta <= 0)),
  };
}
