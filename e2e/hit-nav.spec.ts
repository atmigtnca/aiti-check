import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const SHOTS = 'e2e-artifacts';
const TEXT = '이 문제에 있어 중요하다. 결론적으로 설계에 있어서 핵심이다.';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

async function focusedText(page: Page): Promise<string> {
  return page.evaluate(() => document.activeElement?.textContent ?? '');
}

test('형광펜 사이를 앞뒤 단추로 오가며 그 자리를 짚는다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();

  const nav = page.getByTestId('hit-nav');
  await expect(nav).toContainText('지적 3곳');

  await nav.getByRole('button', { name: '다음 지적' }).click();
  await expect(nav).toContainText('지적 1/3');
  expect(await focusedText(page)).toContain('문제에 있어');

  await nav.getByRole('button', { name: '다음 지적' }).click();
  await expect(nav).toContainText('지적 2/3');
  expect(await focusedText(page)).toContain('결론적으로');

  await nav.getByRole('button', { name: '다음 지적' }).click();
  await expect(nav).toContainText('지적 3/3');
  expect(await focusedText(page)).toContain('설계에 있어서');

  await nav.getByRole('button', { name: '다음 지적' }).click();
  await expect(nav).toContainText('지적 1/3');

  await nav.getByRole('button', { name: '이전 지적' }).click();
  await expect(nav).toContainText('지적 3/3');

  await page.screenshot({ path: `${SHOTS}/21-hit-nav-1280.png`, fullPage: true });
});

test('무시한 지적은 이동 순서에서도 빠지고 남은 지적 수가 함께 줄어든다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();

  const nav = page.getByTestId('hit-nav');
  await nav.getByRole('button', { name: '다음 지적' }).click();
  await expect(nav).toContainText('지적 1/3');

  await page
    .locator('#hit-list, ol.hits')
    .getByRole('button', { name: '무시', exact: true })
    .first()
    .click();
  await expect(nav).toContainText('지적 2곳');
  await nav.getByRole('button', { name: '다음 지적' }).click();
  await expect(nav).toContainText('지적 1/2');
  expect(await focusedText(page)).toContain('결론적으로');

  await page.getByLabel('검사할 글').fill('고칠 곳이 없는 글입니다.');
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.getByTestId('hit-nav')).toHaveCount(0);
});

test('좁은 화면에서도 이동 단추가 가로로 넘치지 않는다', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.getByTestId('hit-nav')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.screenshot({ path: `${SHOTS}/21-hit-nav-360.png`, fullPage: true });
});
