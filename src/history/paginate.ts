export const PAGE_SIZE = 10;

export interface Page<T> {
  items: T[];
  page: number;
  pageCount: number;
  total: number;
}

function pageSizeOf(pageSize: number): number {
  if (!Number.isFinite(pageSize)) return PAGE_SIZE;
  const size = Math.trunc(pageSize);
  return size >= 1 ? size : PAGE_SIZE;
}

export function paginate<T>(items: readonly T[], requestedPage: number, pageSize: number = PAGE_SIZE): Page<T> {
  const list: readonly T[] = Array.isArray(items) ? items : [];
  const size = pageSizeOf(pageSize);
  const total = list.length;
  const pageCount = Math.max(1, Math.ceil(total / size));
  const wanted = Number.isFinite(requestedPage) ? Math.trunc(requestedPage) : 1;
  const page = Math.min(Math.max(wanted, 1), pageCount);
  const start = (page - 1) * size;
  return { items: list.slice(start, start + size), page, pageCount, total };
}
