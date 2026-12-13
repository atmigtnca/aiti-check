const ESCAPED_LITERAL = /^[^A-Za-z0-9]$/;

export interface LiteralFilter {
  readonly literal: string | null;
  readonly groups: readonly (readonly string[])[];
  readonly branches: readonly LiteralFilter[] | null;
  readonly subs: readonly LiteralFilter[];
}

const NO_LITERAL: LiteralFilter | null = null;

export function literalFilter(source: string): LiteralFilter | null {
  const branches = topLevelBranches(source);
  if (branches.length > 1) {
    const collected = branches.map(collectCandidates);
    const literal = commonRun(collected.map((item) => item.runs));
    const groups = sharedGroups(collected.map((item) => item.groups));
    const branchFilters = collected.map(candidateFilter);
    const onlyBranches = branchFilters.every((filter) => filter !== null)
      ? (branchFilters as LiteralFilter[])
      : null;
    return literal === null && groups.length === 0 && onlyBranches === null
      ? NO_LITERAL
      : { literal, groups, branches: onlyBranches, subs: [] };
  }
  return candidateFilter(collectCandidates(source));
}

function candidateFilter(candidates: Candidates): LiteralFilter | null {
  const literal = longestRun(candidates.runs);
  return literal === null && candidates.groups.length === 0 && candidates.subs.length === 0
    ? NO_LITERAL
    : { literal, groups: candidates.groups, branches: null, subs: candidates.subs };
}

export function mayMatch(filter: LiteralFilter | null, text: string): boolean {
  if (filter === null) return true;
  if (filter.literal !== null && !text.includes(filter.literal)) return false;
  if (!filter.groups.every((group) => group.some((alternative) => text.includes(alternative)))) return false;
  if (!filter.subs.every((sub) => mayMatch(sub, text))) return false;
  if (filter.branches !== null && !filter.branches.some((branch) => mayMatch(branch, text))) return false;
  return true;
}

interface Candidates {
  runs: string[];
  groups: string[][];
  subs: LiteralFilter[];
}

function collectCandidates(source: string): Candidates {
  const runs: string[] = [];
  const groups: string[][] = [];
  const subs: LiteralFilter[] = [];
  let run = '';
  let index = 0;
  const flush = (): void => {
    if (run.length >= 1) runs.push(run);
    run = '';
  };
  while (index < source.length) {
    const char = source[index];
    if (char === '\\') {
      const next = source[index + 1] ?? '';
      if (ESCAPED_LITERAL.test(next)) run += next;
      else flush();
      index += 2;
      continue;
    }
    if (char === '[') {
      flush();
      index = skipClass(source, index);
      continue;
    }
    if (char === '(') {
      const group = readGroup(source, index);
      index = group.end;
      if (group.kind === 'literal') run += group.literal;
      else if (group.kind === 'alternatives') {
        flush();
        groups.push(group.alternatives);
      } else if (group.kind === 'sub') {
        flush();
        const sub = literalFilter(group.inner);
        if (sub !== null) subs.push(sub);
      } else flush();
      continue;
    }
    if (char === '|') {
      flush();
      index += 1;
      continue;
    }
    if (char === '*' || char === '?' || char === '{' || char === '+') {
      const quantifier = readQuantifier(source, index);
      if (quantifier.min === 0 && run.length > 0) run = run.slice(0, -1);
      flush();
      index = quantifier.end;
      continue;
    }
    if (char === '.' || char === '^' || char === '$') {
      flush();
      index += 1;
      continue;
    }
    run += char;
    index += 1;
  }
  flush();
  return { runs, groups, subs };
}

function longestRun(runs: readonly string[]): string | null {
  let best: string | null = null;
  for (const run of runs) {
    if (best === null || [...run].length > [...best].length) best = run;
  }
  return best;
}

function commonRun(runsPerBranch: readonly (readonly string[])[]): string | null {
  const [first, ...rest] = runsPerBranch;
  let best: string | null = null;
  for (const candidate of first) {
    const everywhere = rest.every((runs) => runs.some((run) => run.includes(candidate)));
    if (!everywhere) continue;
    if (best === null || [...candidate].length > [...best].length) best = candidate;
  }
  return best;
}

function sharedGroups(groupsPerBranch: readonly string[][][]): string[][] {
  const [first, ...rest] = groupsPerBranch;
  return first.filter((group) => {
    const key = groupKey(group);
    return rest.every((groups) => groups.some((other) => groupKey(other) === key));
  });
}

function groupKey(group: readonly string[]): string {
  return [...group].sort().join('\u0000');
}

function topLevelBranches(source: string): string[] {
  const branches: string[] = [];
  let start = 0;
  let index = 0;
  while (index < source.length) {
    const char = source[index];
    if (char === '\\') {
      index += 2;
      continue;
    }
    if (char === '[') {
      index = skipClass(source, index);
      continue;
    }
    if (char === '(') {
      index = skipGroup(source, index + 1);
      continue;
    }
    if (char === '|') {
      branches.push(source.slice(start, index));
      start = index + 1;
    }
    index += 1;
  }
  if (branches.length === 0) return [source];
  branches.push(source.slice(start));
  return branches;
}

function skipClass(source: string, start: number): number {
  let index = start + 1;
  if (source[index] === '^') index += 1;
  if (source[index] === ']') index += 1;
  while (index < source.length) {
    if (source[index] === '\\') {
      index += 2;
      continue;
    }
    if (source[index] === ']') return index + 1;
    index += 1;
  }
  return index;
}

type GroupScan =
  | { end: number; kind: 'literal'; literal: string }
  | { end: number; kind: 'alternatives'; alternatives: string[] }
  | { end: number; kind: 'sub'; inner: string }
  | { end: number; kind: 'other' };

function readGroup(source: string, start: number): GroupScan {
  let index = start + 1;
  if (source[index] === '?') {
    const prefix = source.slice(index, index + 2);
    if (prefix === '?:') {
      index += 2;
    } else if (prefix === '?=' || prefix === '?!') {
      return { end: skipGroup(source, index + 2), kind: 'other' };
    } else if (source.startsWith('?<=', index) || source.startsWith('?<!', index)) {
      return { end: skipGroup(source, index + 3), kind: 'other' };
    } else {
      return { end: skipGroup(source, index + 1), kind: 'other' };
    }
  }
  const contentStart = index;
  let literal = '';
  let safe = true;
  let alternatives: string[] = [''];
  let branches = true;
  while (index < source.length) {
    const char = source[index];
    if (char === ')') {
      const after = readQuantifier(source, index + 1);
      if (after.min === 0) return { end: after.end, kind: 'other' };
      if (safe) return { end: after.end, kind: 'literal', literal };
      if (branches && alternatives.every((branch) => branch.length > 0)) {
        return { end: after.end, kind: 'alternatives', alternatives };
      }
      return { end: after.end, kind: 'sub', inner: source.slice(contentStart, index) };
    }
    if (char === '\\') {
      const next = source[index + 1] ?? '';
      if (!ESCAPED_LITERAL.test(next)) {
        safe = false;
        branches = false;
      } else if (safe) {
        literal += next;
      }
      if (branches) alternatives[alternatives.length - 1] += ESCAPED_LITERAL.test(next) ? next : '';
      index += 2;
      continue;
    }
    if (char === '[') {
      safe = false;
      branches = false;
      index = skipClass(source, index);
      continue;
    }
    if (char === '(') {
      safe = false;
      branches = false;
      index = skipGroup(source, index + 1);
      continue;
    }
    if (char === '|') {
      safe = false;
      if (branches) alternatives.push('');
      index += 1;
      continue;
    }
    if ('*?{.+^$'.includes(char)) {
      safe = false;
      branches = false;
    } else if (safe) {
      literal += char;
    }
    if (branches) alternatives[alternatives.length - 1] += char;
    index += 1;
  }
  return { end: index, kind: 'other' };
}

function skipGroup(source: string, start: number): number {
  let depth = 1;
  let index = start;
  while (index < source.length) {
    const char = source[index];
    if (char === '\\') {
      index += 2;
      continue;
    }
    if (char === '[') {
      index = skipClass(source, index);
      continue;
    }
    if (char === '(') depth += 1;
    if (char === ')') {
      depth -= 1;
      if (depth === 0) return readQuantifier(source, index + 1).end;
    }
    index += 1;
  }
  return index;
}

interface QuantifierScan {
  end: number;
  min: number;
}

function readQuantifier(source: string, start: number): QuantifierScan {
  const char = source[start];
  if (char === '?' || char === '*') return { end: start + 1, min: 0 };
  if (char === '+') return { end: start + 1, min: 1 };
  if (char !== '{') return { end: start, min: 1 };
  const close = source.indexOf('}', start);
  if (close < 0) return { end: start + 1, min: 0 };
  const min = Number.parseInt(source.slice(start + 1, close).split(',')[0] ?? '', 10);
  return { end: close + 1, min: Number.isFinite(min) ? min : 0 };
}
