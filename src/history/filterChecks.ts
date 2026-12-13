import type { CheckSummary } from './checkModel';

function searchText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function searchable(summary: CheckSummary): string {
  return `${searchText(summary.title)}\n${searchText(summary.memo)}`.normalize('NFD').toLocaleLowerCase('ko');
}

export function filterChecks(records: readonly CheckSummary[], rawQuery: string): CheckSummary[] {
  const query = searchText(rawQuery).trim().normalize('NFD').toLocaleLowerCase('ko');
  if (query === '') return [...records];
  return records.filter(
    (record) => typeof record === 'object' && record !== null && searchable(record).includes(query),
  );
}
