import { expect, test } from '@playwright/test';

const TEXT = '결론적으로 좋다. 결과적으로 나쁘다.';

test('무시한 지적은 새로고침해도 남고, 무시한 문장을 고치면 풀린다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await page.locator('.hits li').first().getByRole('button', { name: '무시' }).click();
  await expect(page.locator('.score-line')).toContainText('무시 1곳 뺌');
  await page.waitForTimeout(600);
  await page.reload();
  await expect(page.getByLabel('검사할 글')).toHaveValue(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.locator('.score-line')).toContainText('무시 1곳 뺌');
  await expect(page.locator('.ignored-hits')).toContainText('무시한 지적 1곳');

  await page.getByLabel('검사할 글').fill('결론적으로 좋다. 결과적으로 아주 나쁘다.');
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.locator('.score-line')).toContainText('무시 1곳 뺌');

  await page.getByLabel('검사할 글').fill('결론적으로 좋은 글이다. 결과적으로 아주 나쁘다.');
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.locator('.score-line')).not.toContainText('무시');
  await expect(page.locator('.ignored-hits')).toHaveCount(0);
});
