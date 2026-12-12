import { type AnalysisResult, analyze } from '../engine/pipeline';
import { lexiconEntries, LexiconRuleAdapter } from '../engine/rules/lexiconAdapter';
import type { Genre, Rule, Span } from '../engine/types';

export const CHANGE_WARN = 0.3;
export const CHANGE_OVER = 0.5;
/** 이 셀 수까지는 정확한 편집 거리를 구한다. 넘으면 선형 시간 추정으로 바꾼다. */
export const EXACT_CHANGE_CELLS = 16_000_000;

export interface RuleDelta {
  ruleId: string;
  name: string;
  before: number;
  after: number;
}

export interface MeaningChange {
  kind: '숫자' | '인용';
  original: string;
}

export interface Comparison {
  before: AnalysisResult;
  after: AnalysisResult;
  reduced: RuleDelta[];
  added: RuleDelta[];
  scoreDelta: number;
  changeRate: number;
  /** 글이 너무 길어 변경률을 추정했는지. */
  changeRateEstimated: boolean;
  changeLevel: '정상' | '경고' | '과윤문';
  meaningChanges: MeaningChange[];
  newRestoreTells: { ruleId: string; name: string; text: string }[];
  improved: boolean;
}

interface EqualEnds {
  xStart: number;
  xEnd: number;
  yStart: number;
  yEnd: number;
}

/** 앞뒤가 같은 구간은 편집 거리에 영향을 주지 않으므로 잘라 낸다. */
function equalEnds(x: string[], y: string[]): EqualEnds {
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

/** 두 줄 DP. 행 하나만큼만 메모리를 쓴다. */
function distance(x: string[], y: string[], ends: EqualEnds): number {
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

/** 글자 단위 편집 거리. 정확하지만 글자 수 곱에 비례한다. */
export function editDistance(a: string, b: string): number {
  const x = [...a];
  const y = [...b];
  return distance(x, y, equalEnds(x, y));
}

/** 글자 두 개 묶음이 얼마나 겹치는지로 바꾼 정도를 선형 시간에 어림한다. */
function estimateChangeRate(x: string[], y: string[], ends: EqualEnds): number {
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

/** 변경률 = 편집 거리 / 긴 쪽 글자 수. 아주 긴 글은 선형 시간 추정을 쓴다. */
export function changeRateInfo(a: string, b: string): ChangeRate {
  const x = [...a];
  const y = [...b];
  const length = Math.max(x.length, y.length);
  if (length === 0) return { rate: 0, estimated: false };
  const ends = equalEnds(x, y);
  const xLength = ends.xEnd - ends.xStart;
  const yLength = ends.yEnd - ends.yStart;
  if (xLength * yLength > EXACT_CHANGE_CELLS) {
    const middle = estimateChangeRate(x, y, ends);
    const rate = (middle * Math.max(xLength, yLength)) / length;
    return { rate: Math.round(Math.min(1, rate) * 1000) / 1000, estimated: true };
  }
  return { rate: Math.round((distance(x, y, ends) / length) * 1000) / 1000, estimated: false };
}

export function changeRate(a: string, b: string): number {
  return changeRateInfo(a, b).rate;
}

const NUMBER = /\d+(?:[.,]\d+)*/g;
const QUOTED = /"([^"\n]+)"|“([^”\n]+)”|‘([^’\n]+)’|「([^」\n]+)」|『([^』\n]+)』/g;

/** 원문의 숫자·따옴표 안 문장이 고친 글에서 사라지거나 바뀌었는지 본다. */
export function meaningChanges(before: string, after: string): MeaningChange[] {
  const out: MeaningChange[] = [];
  const afterNums = after.match(NUMBER) ?? [];
  const pool = [...afterNums];
  for (const n of before.match(NUMBER) ?? []) {
    const i = pool.indexOf(n);
    if (i >= 0) pool.splice(i, 1);
    else out.push({ kind: '숫자', original: n });
  }
  for (const m of before.matchAll(QUOTED)) {
    const inner = m.slice(1).find((g) => g !== undefined)!;
    if (!after.includes(inner)) out.push({ kind: '인용', original: inner });
  }
  return out;
}

const restoreRules: Rule[] = lexiconEntries.filter((e) => e.restore).map((e) => new LexiconRuleAdapter(e).toRule());

/** 원문에 없던 restore: true 표현이 고친 글에 생겼는지 본다. */
export function newRestoreTells(before: string, after: string): Comparison['newRestoreTells'] {
  return restoreRules.flatMap((rule) => {
    if (rule.find(before).length) return [];
    return rule.find(after).map((m) => ({ ruleId: rule.id, name: rule.name, text: after.slice(m.start, m.end) }));
  });
}

function countByRule(spans: Span[]): Map<string, { name: string; n: number }> {
  const m = new Map<string, { name: string; n: number }>();
  for (const s of spans) m.set(s.ruleId, { name: s.name, n: (m.get(s.ruleId)?.n ?? 0) + 1 });
  return m;
}

export function compare(beforeText: string, afterText: string, genre: Genre = '일반'): Comparison {
  const before = analyze(beforeText, genre);
  const after = analyze(afterText, genre);
  const b = countByRule(before.spans);
  const a = countByRule(after.spans);
  const ids = new Set([...b.keys(), ...a.keys()]);
  const deltas: RuleDelta[] = [...ids].map((id) => ({
    ruleId: id,
    name: (b.get(id) ?? a.get(id))!.name,
    before: b.get(id)?.n ?? 0,
    after: a.get(id)?.n ?? 0,
  }));
  const rateInfo = changeRateInfo(before.text, after.text);
  const rate = rateInfo.rate;
  const changes = meaningChanges(before.text, after.text);
  const tells = newRestoreTells(before.text, after.text);
  const scoreDelta = Math.round((after.score.per100 - before.score.per100) * 100) / 100;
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
    newRestoreTells: tells,
    improved: scoreDelta < 0 && changes.length === 0,
  };
}
