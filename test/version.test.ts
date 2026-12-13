import { describe, expect, it } from 'vitest';
import pkg from '../package.json';
import { APP_VERSION, isNewerVersion, parseVersionPayload } from '../src/version';
import { readDeployedVersion } from '../src/ui/NewVersionNotice';

const respond = (body: unknown, ok = true): typeof fetch =>
  (async () => ({ ok, json: async () => body }) as Response) as typeof fetch;

describe('배포 버전 안내', () => {
  it('표시 버전은 package.json 버전과 같다', () => {
    expect(APP_VERSION).toBe(pkg.version);
  });

  it('숫자 자리마다 비교해 1.10이 1.9보다 새 버전이다', () => {
    expect(isNewerVersion('1.10.0', '1.9.0')).toBe(true);
    expect(isNewerVersion('2.0.0', '1.99.99')).toBe(true);
    expect(isNewerVersion('1.0.1', '1.0.0')).toBe(true);
  });

  it('버전 한쪽이 문자열이 아니면 빈 버전으로 보고 아주 긴 숫자 자리도 정밀하게 비교한다', () => {
    expect(isNewerVersion(null as unknown as string, '1.2.3')).toBe(false);
    expect(isNewerVersion(42 as unknown as string, '1.2.3')).toBe(false);
    expect(isNewerVersion('2.0.0', undefined as unknown as string)).toBe(true);
    expect(isNewerVersion('999999999999999999999.0.0', '999999999999999999998.0.0')).toBe(true);
    expect(isNewerVersion('999999999999999999998.0.0', '999999999999999999999.0.0')).toBe(false);
  });

  it('같거나 오래된 버전은 새 버전이 아니다', () => {
    expect(isNewerVersion('1.0.0', '1.0.0')).toBe(false);
    expect(isNewerVersion('1.0.0', '1.0.1')).toBe(false);
    expect(isNewerVersion('1.0.0-rc.1', '1.0.0')).toBe(false);
  });

  it('버전 형식이 아닌 값은 읽지 않는다', () => {
    expect(parseVersionPayload({ version: '1.2.3' })).toBe('1.2.3');
    expect(parseVersionPayload({ version: '1.2.3-rc.1' })).toBe('1.2.3-rc.1');
    expect(parseVersionPayload({ version: '1.2' })).toBeNull();
    expect(parseVersionPayload({ version: '' })).toBeNull();
    expect(parseVersionPayload({ version: 3 })).toBeNull();
    expect(parseVersionPayload(null)).toBeNull();
    expect(parseVersionPayload({})).toBeNull();
  });

  it('배포 주소가 없거나 응답이 실패하면 null이고 화면은 조용하다', async () => {
    expect(await readDeployedVersion(respond({ version: '1.2.3' }))).toBe('1.2.3');
    expect(await readDeployedVersion(respond({ version: '1.2.3' }, false))).toBeNull();
    const brokenJson = (async () => ({ ok: true, json: async () => { throw new SyntaxError('Unexpected token <'); } }) as unknown as Response) as typeof fetch;
    expect(await readDeployedVersion(brokenJson)).toBeNull();
  });
});
