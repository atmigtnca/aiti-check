import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const SHOTS = 'e2e-artifacts';
const EMAIL = `verify-label-${Date.now()}@example.com`;
const PASSWORD = 'secret123';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

async function signUp(page: Page, email: string): Promise<void> {
  await page.goto('/login');
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일').fill(email);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/$/);
}

test('로그인한 미인증 사용자가 로그인 화면에 와도 이메일 칸 이름이 안내 띠와 겹치지 않는다', async ({ page }) => {
  await signUp(page, EMAIL);
  await page.goto('/login');

  await expect(page.getByRole('region', { name: '인증 안내' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '이메일 인증을 마쳐 주세요' })).toBeVisible();
  await expect(page.getByLabel('이메일')).toHaveCount(1);
  await page.getByLabel('이메일').fill(EMAIL);
  await expect(page.getByLabel('이메일')).toHaveValue(EMAIL);
  await page.screenshot({ path: `${SHOTS}/21-verify-label.png`, fullPage: true });
});

test('인증 메일을 보낸 뒤에는 1분이 지나기 전까지 다시 받을 수 없다', async ({ page }) => {
  await signUp(page, `verify-cooldown-${Date.now()}@example.com`);
  await page.getByRole('button', { name: '인증 메일 받기' }).click();

  await expect(page.getByText('인증 메일을 보냈습니다')).toBeVisible();
  const cooling = page.getByRole('button', { name: /^\d+초 뒤 다시 받기$/ });
  await expect(cooling).toBeVisible();
  await expect(cooling).toBeDisabled();
  await expect(page.getByRole('button', { name: '인증 확인' })).toBeEnabled();
  await page.screenshot({ path: `${SHOTS}/21-verify-cooldown.png`, fullPage: true });
});
