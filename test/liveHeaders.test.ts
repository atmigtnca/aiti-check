import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createServer, type Server } from 'node:http';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const SCRIPT = path.join(process.cwd(), 'deploy/live-headers.sh');
const runScript = promisify(execFile);

const FULL_HEADERS: Record<string, string> = {
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
  'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'geolocation=()',
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
};

let server: Server | null = null;

afterEach(async () => {
  if (!server) return;
  await new Promise<void>((resolve) => server?.close(() => resolve()));
  server = null;
});

async function serve(headers: Record<string, string>): Promise<string> {
  server = createServer((_request, response) => {
    response.writeHead(200, { 'Content-Type': 'text/html', ...headers });
    response.end('<!doctype html><title>aiti</title>');
  });
  await new Promise<void>((resolve) => server?.listen(0, '127.0.0.1', () => resolve()));
  const address = server.address();
  if (address === null || typeof address === 'string') throw new Error('주소를 얻지 못했습니다');
  return `http://127.0.0.1:${address.port}/`;
}

async function run(url?: string): Promise<{ status: number; stdout: string; stderr: string }> {
  const args = url === undefined ? [SCRIPT] : [SCRIPT, url];
  try {
    const { stdout, stderr } = await runScript('bash', args, { encoding: 'utf8' });
    return { status: 0, stdout, stderr };
  } catch (error) {
    const failure = error as { code?: number; stdout?: string; stderr?: string };
    return { status: failure.code ?? 1, stdout: failure.stdout ?? '', stderr: failure.stderr ?? '' };
  }
}

describe('배포 뒤 실제 응답의 보안 헤더 확인', () => {
  it('필요한 헤더가 모두 있으면 통과한다', async () => {
    const result = await run(await serve(FULL_HEADERS));
    expect(result.status, result.stdout + result.stderr).toBe(0);
    expect(result.stdout).toContain('보안 헤더 확인');
  });

  it('HSTS가 없으면 어떤 헤더가 빠졌는지 알리고 실패한다', async () => {
    const headers = { ...FULL_HEADERS };
    delete headers['Strict-Transport-Security'];
    const result = await run(await serve(headers));
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('FAIL Strict-Transport-Security: 없음');
  });

  it('X-Content-Type-Options 값이 nosniff가 아니면 실패한다', async () => {
    const result = await run(await serve({ ...FULL_HEADERS, 'X-Content-Type-Options': 'sniff' }));
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('FAIL X-Content-Type-Options');
  });

  it('CSP에 frame-ancestors none이 없으면 실패한다', async () => {
    const result = await run(await serve({ ...FULL_HEADERS, 'Content-Security-Policy': "default-src 'self'" }));
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("FAIL Content-Security-Policy: default-src 'self' (기대 frame-ancestors 'none')");
  });

  it('주소가 응답하지 않으면 실패한다', async () => {
    const closed = await serve(FULL_HEADERS);
    await new Promise<void>((resolve) => server?.close(() => resolve()));
    server = null;
    const result = await run(closed);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('응답을 받지 못했습니다');
  });

  it('주소 없이 부르면 사용법을 알리고 끝난다', async () => {
    const result = await run();
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('usage: live-headers.sh <url>');
  });
});
