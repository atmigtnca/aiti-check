import type { CheckSummary } from './checkModel';

function searchable(summary: CheckSummary): string {
  return `${summary.title}\n${summary.memo}`.normalize('NFD').toLocaleLowerCase('ko');
}

export function filterChecks(records: readonly CheckSummary[], rawQuery: string): CheckSummary[] {
  const query = rawQuery.trim().normalize('NFD').toLocaleLowerCase('ko');
  if (query === '') return [...records];
  return records.filter((record) => searchable(record).includes(query));
}
