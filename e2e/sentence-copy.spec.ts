import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const SHOTS = 'e2e-artifacts';
const ORIGIN = 'http://127.0.0.1:4179';
const TEXT = '이 문제에 있어 중요하다. 기업은 인력 부족이라는 도전을 해결해야 한다.';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('걸린 지적에서 그 문장을 클립보드로 복사한다', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGIN });
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();

  const row = page.locator('.hits > li').first();
  await row.getByRole('button', { name: '문장 복사' }).click();
  await expect(row.getByRole('status')).toHaveText('복사했습니다.');
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('이 문제에 있어 중요하다.');
  await page.screenshot({ path: `${SHOTS}/24-sentence-copy-1280.png`, fullPage: true });
});

test('클립보드가 거절하면 원문에서 직접 고르라고 알린다', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error('denied')) },
    });
  });
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();

  const row = page.locator('.hits > li').first();
  await row.getByRole('button', { name: '문장 복사' }).click();
  await expect(row.getByRole('alert')).toHaveText('복사하지 못했습니다. 원문에서 직접 골라 복사해 주세요.');
  await expect(row.getByRole('button', { name: '문장 복사' })).toBeVisible();
});
