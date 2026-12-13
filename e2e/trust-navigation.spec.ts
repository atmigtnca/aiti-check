import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const SHOTS = 'e2e-artifacts';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('긴 안내 문서의 목차에서 절로 바로 가고 다음 문서로 이어진다', async ({ page }) => {
  await page.goto('/privacy');
  await expect(page).toHaveTitle('개인정보 처리방침 · AI 티 검사기');
  const toc = page.getByRole('navigation', { name: '이 문서의 목차' });
  await expect(toc.getByRole('button').first()).toBeVisible();
  const sectionCount = await page.locator('.trust-section').count();
  expect(sectionCount).toBeGreaterThan(4);
  await expect(toc.getByRole('button')).toHaveCount(sectionCount);

  await toc.getByRole('button', { name: '얼마나 두나' }).click();
  const heading = page.getByRole('heading', { level: 3, name: '얼마나 두나' });
  await expect(heading).toBeFocused();
  const box = await heading.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.y).toBeLessThan(720);

  const next = page.getByRole('navigation', { name: '다른 안내 문서' }).getByRole('link', { name: '다음 문서: 이용 약관' });
  await next.click();
  await expect(page).toHaveURL(/\/terms$/);
  await expect(page).toHaveTitle('이용 약관 · AI 티 검사기');
  await expect(page.getByRole('navigation', { name: '다른 안내 문서' }).getByRole('link', { name: '이전 문서: 개인정보 처리방침' })).toBeVisible();
});

test('첫 문서에는 이전 문서가 없고 마지막 문서에는 다음 문서가 없다', async ({ page }) => {
  await page.goto('/about');
  const nav = page.getByRole('navigation', { name: '다른 안내 문서' });
  await expect(nav.getByRole('link', { name: '다음 문서: 개인정보 처리방침' })).toBeVisible();
  await expect(nav.getByRole('link', { name: '이전 문서' })).toHaveCount(0);

  await page.goto('/licenses');
  await expect(nav.getByRole('link', { name: '이전 문서: 이용 약관' })).toBeVisible();
  await expect(nav.getByRole('link', { name: '다음 문서' })).toHaveCount(0);
});

test.describe('좁은 화면', () => {
  test.use({ viewport: { width: 360, height: 800 } });

  test('360px에서 목차와 문서 이동이 넘치지 않고 손가락으로 누를 만하다', async ({ page }) => {
    await page.goto('/terms');
    await expect(page.getByRole('navigation', { name: '이 문서의 목차' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    const small = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('.trust-toc button, .trust-next a')]
        .filter((element) => element.getClientRects().length > 0)
        .map((element) => Math.round(element.getBoundingClientRect().height))
        .filter((height) => height < 44),
    );
    expect(small).toEqual([]);
    await page.screenshot({ path: `${SHOTS}/21-trust-01-narrow.png`, fullPage: false });
  });
});
