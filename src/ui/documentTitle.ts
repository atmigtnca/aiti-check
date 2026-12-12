import { useEffect } from 'react';

export const SITE_TITLE = 'AI 티 검사기';

export function useDocumentTitle(page: string | null): void {
  useEffect(() => {
    document.title = page ? `${page} · ${SITE_TITLE}` : SITE_TITLE;
  }, [page]);
}
