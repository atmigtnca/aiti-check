import { expect, test } from '@playwright/test';

const EMAIL = `rules-history-${Date.now()}@example.com`;
const PASSWORD = 'secret123';
const TEXT = '이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다.';

test('저장한 기록에서 자주 걸린 규칙을 규칙 화면에서 찾고 거른다', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일').fill(EMAIL);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사' }).click();
  await expect(page.getByTestId('score')).toBeVisible();
  await page.getByRole('button', { name: '기록 저장' }).click();
  await expect(page.getByText('저장됨')).toBeVisible();

  await page.getByRole('link', { name: '검사 규칙' }).click();
  await expect(page).toHaveURL(/\/rules$/);
  const panel = page.getByTestId('history-rules');
  await expect(panel).toContainText('저장한 기록에서 자주 걸린 규칙');
  await expect(panel).toContainText('A-3');
  await expect(panel).toContainText('3회');

  await panel.getByRole('button', { name: /A-3/ }).click();
  await expect(page.getByLabel('규칙 찾기')).toHaveValue('A-3');
  const usedRule = page.locator('.rule-list li').filter({ hasText: '기록 3회' });
  await expect(usedRule).toHaveCount(1);
  await expect(usedRule).toContainText('A-3');
});
