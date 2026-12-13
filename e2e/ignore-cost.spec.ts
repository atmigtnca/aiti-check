import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const SHOTS = 'e2e-artifacts';
const TEXT = '결론적으로 좋다.';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

async function checkIgnoredSentence(page: Page) {
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await page.locator('.score-detail button.disclosure-trigger').click();
  await expect(page.getByTestId('ignored-score')).toHaveCount(0);
  await page.locator('.hits li').first().getByRole('button', { name: '무시' }).click();
  const ignored = page.getByTestId('ignored-score');
  await expect(ignored).toContainText('무시한 지적 1곳');
  await expect(ignored).toContainText('모두 되살리면 걸린 곳 1개·37.5점(높음)이 됩니다');
  await expect(ignored).toContainText('지금보다 37.5점 높습니다');
  await expect(page.locator('.score-line')).toContainText('점수 0 / 100자');
}

test('점수 상세에 무시한 지적을 모두 되살릴 때의 점수와 걸린 곳 수를 보여 준다', async ({ page }) => {
  await checkIgnoredSentence(page);
  await page.screenshot({ path: `${SHOTS}/25-ignore-cost-1280.png`, fullPage: true });

  await page.locator('.ignored-hits button.disclosure-trigger').click();
  await page.locator('.ignored-hits').getByRole('button', { name: '모두 되살리기' }).click();
  await expect(page.getByTestId('ignored-score')).toHaveCount(0);
  await expect(page.locator('.score-line')).toContainText('점수 37.5');
});

test('360px 화면에서도 되살릴 때의 점수 안내가 가로로 넘치지 않는다', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await checkIgnoredSentence(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.screenshot({ path: `${SHOTS}/25-ignore-cost-360.png`, fullPage: true });
});
