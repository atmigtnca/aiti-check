import { expect, test } from '@playwright/test';

test('없는 주소는 안내 화면과 돌아갈 길을 보여 준다', async ({ page }) => {
  await page.goto('/no-such-page');
  await expect(page.getByRole('heading', { name: '주소를 찾을 수 없습니다' })).toBeVisible();
  await expect(page).toHaveTitle('주소를 찾을 수 없습니다 · AI 티 검사기');
  const card = page.locator('main section.panel');
  await expect(card.getByRole('link', { name: '글 검사' })).toHaveAttribute('href', '/');
  await expect(card.getByRole('link', { name: '검사 규칙' })).toHaveAttribute('href', '/rules');
  await expect(card.getByRole('link', { name: '내 기록' })).toHaveAttribute('href', '/me');

  await card.getByRole('link', { name: '글 검사' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByLabel('검사할 글')).toBeVisible();
});
