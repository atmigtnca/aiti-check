import type { FixItem, RewritePrompt } from './promptBuilder';

export const PROMPT_CHAR_MAX = 30_000;

const FIX_HEADER = '\n[고칠 곳] ';
const FOOTER_START = '\n\n[출력 전 확인]';
const SENTENCE_SAMPLE = 5;
const EXPRESSION_SAMPLE = 3;

interface RuleGroup {
  ruleName: string;
  prescriptions: string[];
  sentences: number[];
  expressions: string[];
}

function groupByRule(items: readonly FixItem[]): RuleGroup[] {
  const groups = new Map<string, RuleGroup>();
  for (const item of items) {
    const existing = groups.get(item.ruleName);
    const expressions = item.expression.split(' / ');
    if (!existing) {
      groups.set(item.ruleName, { ruleName: item.ruleName, prescriptions: [...item.prescriptions], sentences: [item.sentence], expressions });
      continue;
    }
    if (!existing.sentences.includes(item.sentence)) existing.sentences.push(item.sentence);
    for (const expression of expressions) {
      if (!existing.expressions.includes(expression)) existing.expressions.push(expression);
    }
    for (const prescription of item.prescriptions) {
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
    total > SENTENCE_SAMPLE
      ? `문장 ${numbers.slice(0, SENTENCE_SAMPLE).join(', ')} 외 ${total - SENTENCE_SAMPLE}곳`
      : `문장 ${numbers.join(', ')}`;
  const expressions = group.expressions.map((expression) => `"${expression}"`);
  return `${places} · 표현 ${sample(expressions, EXPRESSION_SAMPLE)}`;
}

function renderSection(groups: readonly RuleGroup[], detailed: boolean): string {
  const total = groups.reduce((sum, group) => sum + group.sentences.length, 0);
  const lines = [
    `[고칠 곳] 긴 글이라 규칙 ${groups.length}가지로 묶었습니다. 걸린 곳 ${total}곳. 아래 규칙에 걸린 표현이 나오는 문장이 표시한 곳이며, 모두 고칩니다.`,
  ];
  groups.forEach((group, index) => {
    lines.push(`${index + 1}. ${group.ruleName} — ${group.prescriptions.join(' / ')}`);
    if (detailed) lines.push(`   - ${detailLine(group)}`);
  });
  return lines.join('\n');
}

export function fitPromptToLimit(prompt: string, spec: RewritePrompt): string {
  if (prompt.length <= PROMPT_CHAR_MAX) return prompt;
  const headerEnd = prompt.indexOf(FIX_HEADER);
  const footerStart = prompt.indexOf(FOOTER_START, headerEnd);
  if (headerEnd < 0 || footerStart < 0) return prompt;
  const head = prompt.slice(0, headerEnd);
  const foot = prompt.slice(footerStart);
  const groups = groupByRule(spec.items);
  const detailed = `${head}\n${renderSection(groups, true)}${foot}`;
  if (detailed.length <= PROMPT_CHAR_MAX) return detailed;
  return `${head}\n${renderSection(groups, false)}${foot}`;
}
