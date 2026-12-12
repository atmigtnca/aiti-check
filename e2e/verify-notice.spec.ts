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
