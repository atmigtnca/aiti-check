import { MAX_MEMO_LENGTH, MAX_TITLE_LENGTH, type CheckDraft } from './checkModel';

export type SaveFieldProblem = 'title' | 'memo' | null;

function textOf(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export function saveFieldProblem(title: string, memo: string): SaveFieldProblem {
  if ([...textOf(title).trim()].length > MAX_TITLE_LENGTH) return 'title';
  if ([...textOf(memo)].length > MAX_MEMO_LENGTH) return 'memo';
  return null;
}

export function saveFieldMessage(problem: SaveFieldProblem): string | null {
  if (problem === 'title') return `제목은 ${MAX_TITLE_LENGTH}자까지 쓸 수 있습니다.`;
  if (problem === 'memo') return `메모는 ${MAX_MEMO_LENGTH}자까지 쓸 수 있습니다.`;
  return null;
}

export function withSaveFields(draft: CheckDraft, title: string, memo: string): CheckDraft {
  const trimmed = textOf(title).trim();
  return { ...draft, title: trimmed === '' ? draft.title : trimmed, memo: textOf(memo) };
}
