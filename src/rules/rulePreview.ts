import { RuleSetValidationError, compilePattern } from './ruleSetModel';

export const PREVIEW_HITS_MAX = 5;
export const PREVIEW_SCAN_MAX = 200;
const CONTEXT_CHARS = 24;
const CONTEXT_MAX = 90;
const BOUNDARY = /[.!?…\n]/;

export interface RulePreviewHit {
  readonly index: number;
  readonly excerpt: string;
}

export type RulePreview =
  | { readonly status: 'idle' }
  | { readonly status: 'invalid'; readonly message: string }
  | { readonly status: 'ready'; readonly total: number; readonly capped: boolean; readonly hits: readonly RulePreviewHit[] };

export type ExampleVerdict = 'empty' | 'invalid' | 'matches' | 'clean';

function excerptAround(text: string, start: number, end: number): string {
  let from = Math.max(0, start - CONTEXT_CHARS);
  let to = Math.min(text.length, end + CONTEXT_CHARS);
  const floor = Math.max(0, start - CONTEXT_MAX);
  const ceiling = Math.min(text.length, end + CONTEXT_MAX);
  while (from > floor && !BOUNDARY.test(text[from - 1])) from--;
  while (to < ceiling && !BOUNDARY.test(text[to])) to++;
  const body = text.slice(from, to).trim();
  const lead = from > 0 ? '…' : '';
  const tail = to < text.length ? '…' : '';
  return `${lead}${body}${tail}`;
}

export function previewRule(pattern: string, text: string): RulePreview {
  if (!pattern.trim()) return { status: 'idle' };
  let regex: RegExp;
  try {
    regex = compilePattern(pattern);
  } catch (caught) {
    if (caught instanceof RuleSetValidationError) return { status: 'invalid', message: caught.message };
    throw caught;
  }
  const hits: RulePreviewHit[] = [];
  let total = 0;
  regex.lastIndex = 0;
  for (let exec = regex.exec(text); exec !== null; exec = regex.exec(text)) {
    total++;
    if (hits.length < PREVIEW_HITS_MAX) {
      hits.push({ index: total, excerpt: excerptAround(text, exec.index, exec.index + exec[0].length) });
    }
    if (total >= PREVIEW_SCAN_MAX) return { status: 'ready', total, capped: true, hits };
    if (exec[0] === '') regex.lastIndex++;
  }
  return { status: 'ready', total, capped: false, hits };
}

function verdictFor(regex: RegExp | null, example: string): ExampleVerdict {
  const text = example.trim();
  if (!text) return 'empty';
  if (!regex) return 'invalid';
  regex.lastIndex = 0;
  return regex.test(text) ? 'matches' : 'clean';
}

export function exampleVerdicts(
  pattern: string,
  goodExample: string,
  badExample: string,
): { readonly good: ExampleVerdict; readonly bad: ExampleVerdict } {
  let regex: RegExp | null = null;
  if (pattern.trim()) {
    try {
      regex = compilePattern(pattern);
    } catch {
      regex = null;
    }
  }
  return { good: verdictFor(regex, goodExample), bad: verdictFor(regex, badExample) };
}

export interface ExampleMatches {
  readonly count: number;
  readonly texts: readonly string[];
}

export const EXAMPLE_TEXT_MAX = 5;

export function exampleMatches(pattern: string, example: string): ExampleMatches {
  const text = example.trim();
  if (!pattern.trim() || !text) return { count: 0, texts: [] };
  let regex: RegExp;
  try {
    regex = compilePattern(pattern);
  } catch {
    return { count: 0, texts: [] };
  }
  const texts: string[] = [];
  let count = 0;
  regex.lastIndex = 0;
  for (let exec = regex.exec(text); exec !== null; exec = regex.exec(text)) {
    count++;
    if (texts.length < EXAMPLE_TEXT_MAX && !texts.includes(exec[0])) texts.push(exec[0]);
    if (exec[0] === '') regex.lastIndex++;
  }
  return { count, texts };
}
