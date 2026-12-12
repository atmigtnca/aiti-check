const INVISIBLE = /[\u200B-\u200D\u2060\uFEFF]/g;

export function normalizeEmail(value: string): string {
  return value.normalize('NFKC').replace(INVISIBLE, '').trim().toLowerCase();
}
