import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const SHOTS = 'e2e-artifacts';
const TEXT = '연결이 끊겨도 쓰던 글은 화면에 남아야 한다.';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('연결이 끊기면 위 띠로 알리고 연결이 돌아오면 사라진다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(TEXT);
  await expect(page.getByTestId('offline-notice')).toHaveCount(0);

  await page.context().setOffline(true);
  const notice = page.getByTestId('offline-notice');
  await expect(notice).toBeVisible();
  await expect(notice).toContainText('인터넷 연결이 끊겼습니다');
  await expect(notice).toContainText('쓰던 글은 이 화면에 남아 있습니다');
  await page.screenshot({ path: `${SHOTS}/16-offline-1280.png`, fullPage: true });

  await page.setViewportSize({ width: 360, height: 800 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await page.screenshot({ path: `${SHOTS}/16-offline-360.png`, fullPage: true });

  await page.context().setOffline(false);
  await expect(notice).toHaveCount(0);
  await expect(page.getByLabel('검사할 글')).toHaveValue(TEXT);
});
