import { expect, test } from '@playwright/test';

const TEXT = '이 문제에 있어 중요하다. 이 문제에 있어 중요하다. 결론적으로 좋다.';
const EDITED = `${TEXT} 덧붙인 문장이다.`;

test('같은 문장이 두 번 있어도 무시한 곳 하나만 다시 검사 뒤에도 남는다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();

  const rows = page.locator('.hits li');
  await expect(rows).toHaveCount(3);
  await rows.first().getByRole('button', { name: '무시' }).click();
  await expect(page.locator('.hits li.ignored')).toHaveCount(1);
  await expect(page.locator('.score-line')).toContainText('무시 1곳 뺌');

  await page.getByLabel('검사할 글').fill(EDITED);
  await expect(page.getByText('검사한 뒤 글이 바뀌었습니다.')).toBeVisible();
  await page.getByRole('button', { name: '다시 검사' }).click();

  await expect(rows).toHaveCount(3);
  await expect(page.locator('.hits li.ignored')).toHaveCount(1);
  await expect(page.locator('.score-line')).toContainText('무시 1곳 뺌');
  await expect(page.locator('.ignored-hits button.disclosure-trigger')).toHaveText('무시한 지적 1곳');
});
