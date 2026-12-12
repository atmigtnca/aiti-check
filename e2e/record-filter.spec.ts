import { expect, test } from '@playwright/test';

const EMAIL = `record-filter-${Date.now()}@example.com`;
const PASSWORD = 'secret123';
const PAPER = '논문 초안 기록';
const GENERAL = '일반 초안 기록';
const AI_TEXT = '결론적으로 이 사업은 매우 중요하다. 또한, 잠재력을 잠금 해제할 수 있다.';

test('내 기록을 장르로 걸러 보고 빈 조건을 안내한다', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일').fill(EMAIL);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByLabel('검사할 글').fill(AI_TEXT);
  await page.getByLabel('장르').selectOption('논문');
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await page.getByLabel('저장할 제목').fill(PAPER);
  await page.getByRole('button', { name: '기록 저장' }).click();
  await expect(page.getByText('저장됨')).toBeVisible();

  await page.getByLabel('검사할 글').fill(AI_TEXT);
  await page.getByLabel('장르').selectOption('일반');
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await page.getByLabel('저장할 제목').fill(GENERAL);
  await page.getByRole('button', { name: '기록 저장' }).click();
  await expect(page.getByText('저장됨')).toBeVisible();

  await page.goto('/me');
  await expect(page.locator('.records li')).toHaveCount(2);

  await page.getByLabel('장르').selectOption('논문');
  await expect(page.locator('.records li')).toHaveCount(1);
  await expect(page.locator('.records li')).toContainText(PAPER);
  await expect(page.getByText('찾은 기록 1개')).toBeVisible();

  await page.getByLabel('장르').selectOption('메일');
  await expect(page.locator('.records li')).toHaveCount(0);
  await expect(page.getByText('고른 장르·등급과 맞는 기록이 없습니다. 조건을 바꿔 보세요.')).toBeVisible();

  await page.getByLabel('장르').selectOption('전체');
  await expect(page.locator('.records li')).toHaveCount(2);
});
