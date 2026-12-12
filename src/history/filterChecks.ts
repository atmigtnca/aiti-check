import type { CheckSummary } from './checkModel';

function searchable(summary: CheckSummary): string {
  return `${summary.title}\n${summary.memo}`.toLocaleLowerCase('ko');
}

export function filterChecks(records: readonly CheckSummary[], rawQuery: string): CheckSummary[] {
  const query = rawQuery.trim().toLocaleLowerCase('ko');
  if (query === '') return [...records];
  return records.filter((record) => searchable(record).includes(query));
}
