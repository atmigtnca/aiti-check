import pkg from '../package.json';

export const APP_VERSION: string = pkg.version;

export const VERSION_ENDPOINT = '/version.json';

export function parseVersionPayload(raw: unknown): string | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const version = (raw as { version?: unknown }).version;
  if (typeof version !== 'string') return null;
  return /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(version) ? version : null;
}

function numericParts(version: string): number[] {
  return version.split(/[-+]/)[0].split('.').slice(0, 3).map((part) => Number.parseInt(part, 10) || 0);
}

export function isNewerVersion(remote: string, current: string): boolean {
  const a = numericParts(remote);
  const b = numericParts(current);
  for (let i = 0; i < 3; i += 1) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  }
  return false;
}
