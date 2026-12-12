import {
  PREVIEW_PORT_COUNT,
  PREVIEW_PORT_FIRST,
  previewOriginFor,
  previewPortFor,
} from '../e2e/support/previewPort';

const CHECKOUT_ROOTS = [
  '/srv/check',
  '/srv/check-verify-1a2b3c4',
  '/srv/check-verify-9876543',
  '/srv/check-verify-abcdef0',
  '/srv/check-verify-0123456',
  '/srv/ci/aiti-check',
  '/tmp/checkout-a',
  '/tmp/checkout-b',
];

describe('미리보기 포트', () => {
  test('체크아웃 경로마다 다른 포트를 골라 남은 서버와 부딪히지 않는다', () => {
    const ports = CHECKOUT_ROOTS.map(previewPortFor);
    expect(new Set(ports).size).toBe(CHECKOUT_ROOTS.length);
  });

  test('포트는 범위 안의 정수이고 같은 경로에는 늘 같은 포트를 낸다', () => {
    for (const root of CHECKOUT_ROOTS) {
      const port = previewPortFor(root);
      expect(Number.isInteger(port)).toBe(true);
      expect(port).toBeGreaterThanOrEqual(PREVIEW_PORT_FIRST);
      expect(port).toBeLessThan(PREVIEW_PORT_FIRST + PREVIEW_PORT_COUNT);
      expect(previewPortFor(['', root].join(''))).toBe(port);
    }
  });

  test('주소는 고른 포트를 그대로 쓴다', () => {
    const root = '/srv/check';
    expect(previewOriginFor(root)).toBe(`http://127.0.0.1:${previewPortFor(root)}`);
  });

  test('개발 서버·다른 서비스·에뮬레이터 포트 대역을 피한다', () => {
    expect(PREVIEW_PORT_FIRST).toBeGreaterThan(8080);
    expect(PREVIEW_PORT_FIRST + PREVIEW_PORT_COUNT - 1).toBeLessThan(14400);
  });
});
