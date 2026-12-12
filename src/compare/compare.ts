import { type AnalysisResult, analyze } from '../engine/pipeline';
import { lexiconEntries, LexiconRuleAdapter } from '../engine/rules/lexiconAdapter';
import type { Genre, Rule, Span } from '../engine/types';

export const CHANGE_WARN = 0.3;
export const CHANGE_OVER = 0.5;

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
  changeLevel: '정상' | '경고' | '과윤문';
  meaningChanges: MeaningChange[];
  newRestoreTells: { ruleId: string; name: string; text: string }[];
  improved: boolean;
}

/** 글자 단위 편집 거리(두 줄 DP). */
export function editDistance(a: string, b: string): number {
  const x = [...a];
  const y = [...b];
  let prev = Array.from({ length: y.length + 1 }, (_, j) => j);
  for (let i = 1; i <= x.length; i++) {
    const cur = [i];
    for (let j = 1; j <= y.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[y.length];
}

/** 변경률 = 편집 거리 / 긴 쪽 글자 수. */
export function changeRate(a: string, b: string): number {
  const len = Math.max([...a].length, [...b].length);
  return len === 0 ? 0 : Math.round((editDistance(a, b) / len) * 1000) / 1000;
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
  const rate = changeRate(before.text, after.text);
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
    changeLevel: rate > CHANGE_OVER ? '과윤문' : rate > CHANGE_WARN ? '경고' : '정상',
    meaningChanges: changes,
    newRestoreTells: tells,
    improved: scoreDelta < 0 && changes.length === 0,
  };
}
