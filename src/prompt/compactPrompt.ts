import type { FixItem, RewritePrompt } from './promptBuilder';

export const PROMPT_CHAR_MAX = 30_000;

function codePointLength(text: string): number {
  let pairs = 0;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    if (code < 0xd800 || code > 0xdbff) continue;
    const next = text.charCodeAt(index + 1);
    if (next >= 0xdc00 && next <= 0xdfff) {
      pairs += 1;
      index += 1;
    }
  }
  return text.length - pairs;
}

const FIX_HEADER = '\n[고칠 곳] ';
const FOOTER_START = '\n\n[출력 전 확인]';
const SENTENCE_SAMPLE = 5;
const EXPRESSION_SAMPLE = 3;

function findingText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function findingPoints(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function findingSentence(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 1 ? Math.trunc(value) : null;
}

function findingPrescriptions(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : [];
}

function limitToMax(text: string): string {
  if (codePointLength(text) <= PROMPT_CHAR_MAX) return text;
  return [...text].slice(0, PROMPT_CHAR_MAX).join('');
}

interface RuleGroup {
  ruleName: string;
  prescriptions: string[];
  sentences: number[];
  expressions: string[];
  points: number;
}

function groupByRule(items: readonly FixItem[] | null | undefined): RuleGroup[] {
  const groups = new Map<string, RuleGroup>();
  if (!Array.isArray(items)) return [];
  for (const rawItem of items) {
    if (!rawItem || typeof rawItem !== 'object') continue;
    const item = rawItem;
    const ruleName = findingText(item.ruleName);
    const sentence = findingSentence(item.sentence);
    const expressions = findingText(item.expression)
      .split(' / ')
      .filter((expression) => expression !== '');
    const prescriptions = findingPrescriptions(item.prescriptions);
    const existing = groups.get(ruleName);
    if (!existing) {
      groups.set(ruleName, {
        ruleName,
        prescriptions,
        sentences: sentence === null ? [] : [sentence],
        expressions,
        points: findingPoints(item.points),
      });
      continue;
    }
    existing.points += findingPoints(item.points);
    if (sentence !== null && !existing.sentences.includes(sentence)) existing.sentences.push(sentence);
    for (const expression of expressions) {
      if (!existing.expressions.includes(expression)) existing.expressions.push(expression);
    }
    for (const prescription of prescriptions) {
      if (!existing.prescriptions.includes(prescription)) existing.prescriptions.push(prescription);
    }
  }
  return [...groups.values()];
}

function sample(values: readonly string[], limit: number): string {
  if (values.length <= limit) return values.join(', ');
  return `${values.slice(0, limit).join(', ')} 외 ${values.length - limit}개`;
}

function detailLine(group: RuleGroup): string {
  const numbers = group.sentences.map(String);
  const total = group.sentences.length;
  const places =
    total === 0
      ? '문장 번호 없음'
      : total > SENTENCE_SAMPLE
        ? `문장 ${numbers.slice(0, SENTENCE_SAMPLE).join(', ')} 외 ${total - SENTENCE_SAMPLE}곳`
        : `문장 ${numbers.join(', ')}`;
  const expressions = group.expressions.map((expression) => `"${expression}"`);
  return `${places} · 표현 ${sample(expressions, EXPRESSION_SAMPLE)}`;
}

function headerLine(groups: readonly RuleGroup[]): string {
  const total = groups.reduce((sum, group) => sum + group.sentences.length, 0);
  return `[고칠 곳] 긴 글이라 규칙 ${groups.length}가지로 묶었습니다. 걸린 곳 ${total}곳. 아래 규칙에 걸린 표현이 나오는 문장이 표시한 곳이며, 모두 고칩니다.`;
}

function renderSection(groups: readonly RuleGroup[], detailed: boolean): string {
  const lines = [headerLine(groups)];
  groups.forEach((group, index) => {
    lines.push(`${index + 1}. ${group.ruleName} — ${group.prescriptions.join(' / ')}`);
    if (detailed) lines.push(`   - ${detailLine(group)}`);
  });
  return lines.join('\n');
}

function briefLine(group: RuleGroup, index: number): string {
  return `${index + 1}. ${group.ruleName} — ${group.prescriptions[0] ?? ''}`;
}

function droppedTail(count: number): string {
  return `외 ${count}가지 규칙도 원문에서 찾아 모두 고칩니다.`;
}

function fitSection(head: string, foot: string, groups: readonly RuleGroup[]): string {
  const header = headerLine(groups);
  const headLength = codePointLength(head);
  const footLength = codePointLength(foot);
  const headerLength = codePointLength(header);
  const lineLengths = new Map<string, number>();
  const lineLength = (line: string): number => {
    const cached = lineLengths.get(line);
    if (cached !== undefined) return cached;
    const length = codePointLength(line);
    lineLengths.set(line, length);
    return length;
  };
  const totalLength = (lines: readonly string[]): number =>
    headLength + 1 + headerLength + lines.reduce((sum, line) => sum + lineLength(line), 0) + lines.length + footLength;
  const byPoints = [...groups].sort((left, right) => right.points - left.points);
  const kept: RuleGroup[] = [];
  for (const group of byPoints) {
    const candidate = [...kept, group];
    const lines = candidate.map((entry, index) => briefLine(entry, index));
    const dropped = groups.length - candidate.length;
    if (dropped > 0) lines.push(droppedTail(dropped));
    if (totalLength(lines) <= PROMPT_CHAR_MAX) kept.push(group);
  }
  const droppedGroups = byPoints.filter((group) => !kept.includes(group));
  let tail = droppedGroups.length > 0 ? droppedTail(droppedGroups.length) : '';
  if (droppedGroups.length > 0) {
    const named: string[] = [];
    for (const group of droppedGroups) {
      const trial = [...named, group.ruleName];
      const rest = droppedGroups.length - trial.length;
      const candidateTail = `외 ${droppedGroups.length}가지 규칙도 원문에서 찾아 모두 고칩니다: ${trial.join(', ')}${rest > 0 ? ` 외 ${rest}개 규칙` : ''}`;
      const keptLines = kept.map((entry, index) => briefLine(entry, index));
      if (totalLength([...keptLines, candidateTail]) <= PROMPT_CHAR_MAX) named.push(group.ruleName);
    }
    if (named.length > 0) {
      const rest = droppedGroups.length - named.length;
      tail = `외 ${droppedGroups.length}가지 규칙도 원문에서 찾아 모두 고칩니다: ${named.join(', ')}${rest > 0 ? ` 외 ${rest}개 규칙` : ''}`;
    }
  }
  const lines = [...kept.map((entry, index) => briefLine(entry, index)), ...(tail === '' ? [] : [tail])];
  return totalLength(lines) <= PROMPT_CHAR_MAX ? [header, ...lines].join('\n') : header;
}

export function fitPromptToLimit(prompt: string, spec: RewritePrompt): string {
  const source = findingText(prompt);
  if (codePointLength(source) <= PROMPT_CHAR_MAX) return source;
  const headerEnd = source.indexOf(FIX_HEADER);
  const footerStart = source.indexOf(FOOTER_START, headerEnd);
  if (headerEnd < 0 || footerStart < 0) return limitToMax(source);
  const head = source.slice(0, headerEnd);
  const foot = source.slice(footerStart);
  const groups = groupByRule(spec?.items);
  const detailed = `${head}\n${renderSection(groups, true)}${foot}`;
  if (codePointLength(detailed) <= PROMPT_CHAR_MAX) return detailed;
  const prescriptions = `${head}\n${renderSection(groups, false)}${foot}`;
  if (codePointLength(prescriptions) <= PROMPT_CHAR_MAX) return prescriptions;
  return limitToMax(`${head}\n${fitSection(head, foot, groups)}${foot}`);
}
