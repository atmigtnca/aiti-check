import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const SHOTS = 'e2e-artifacts';
const TEXT = '이 문제에 있어 중요하다. 기업은 인력 부족이라는 도전을 해결해야 한다.';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('걸린 항목을 규칙과 수준으로 걸러 보고 조건을 지운다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();

  const rows = page.locator('.hits > li');
  await expect(page.getByTestId('hit-filter')).toBeVisible();
  await expect(page.getByTestId('hit-filter-summary')).toContainText('남은 지적 2곳');
  await expect(rows).toHaveCount(2);

  await page.getByLabel('수준').selectOption('conditional');
  await expect(page.getByTestId('hit-filter-summary')).toContainText('지금 조건 1곳');
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText('도전을 해결하다');
  await expect(rows).not.toContainText('AST-28');

  await page.getByLabel('수준').selectOption('priority');
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText('~에 있어서');
  await expect(rows).not.toContainText('WEB-079');

  await page.getByLabel('규칙').selectOption('AST-28');
  await expect(page.getByTestId('hit-filter-empty')).toContainText('이 조건에 맞는 지적이 없습니다.');
  await expect(rows).toHaveCount(0);
  await page.getByRole('button', { name: '조건 지우기' }).click();
  await expect(rows).toHaveCount(2);

  await rows.first().getByRole('button', { name: '무시' }).click();
  await expect(page.getByTestId('hit-filter-summary')).toContainText('무시 1곳');
  await page.getByLabel(/무시한 지적 숨기기/).check();
  await expect(rows).toHaveCount(1);
  await expect(page.getByTestId('hit-filter-summary')).toContainText('남은 지적 1곳');
  await page.screenshot({ path: `${SHOTS}/23-hit-filter-1280.png`, fullPage: true });

  await page.getByLabel(/무시한 지적 숨기기/).uncheck();
  await expect(rows).toHaveCount(2);
  await page.getByLabel('수준').selectOption('conditional');
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText('도전을 해결하다');
});

test('360px에서도 거르개 조작부가 잘리지 않고 44px를 지킨다', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.getByTestId('hit-filter')).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const sizes = await page.locator('.hit-filter select').evaluateAll((elements) =>
    elements.map((element) => element.getBoundingClientRect().height),
  );
  expect(sizes.length).toBe(2);
  expect(sizes.every((height) => height >= 44)).toBe(true);
  await page.screenshot({ path: `${SHOTS}/23-hit-filter-360.png`, fullPage: true });
});
