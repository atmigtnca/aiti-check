import { expect, test, type Page } from '@playwright/test';

const PASSWORD = 'secret123';

function uniqueEmail(tag: string): string {
  return `guard-${tag}-${Date.now()}@example.com`;
}

async function openSignup(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/login');
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일').fill(email);
  await page.getByLabel('비밀번호').fill(password);
}

test('가입 화면이 짧은 비밀번호를 제출 전에 막고 남은 자릿수를 알려 준다', async ({ page }) => {
  const email = uniqueEmail('short');
  await page.goto('/login');
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await expect(page.getByText('비밀번호는 6자 이상이면 됩니다.')).toBeVisible();
  await page.getByLabel('이메일').fill(email);
  await page.getByLabel('비밀번호').fill('12345');
  await expect(page.getByText('비밀번호는 6자 이상이어야 합니다. 1자 더 필요합니다.')).toBeVisible();
  await expect(page.getByRole('button', { name: '가입하기' })).toBeDisabled();

  await page.getByLabel('비밀번호').fill(PASSWORD);
  await expect(page.getByText('1자 더 필요합니다.')).toHaveCount(0);
  await expect(page.getByRole('button', { name: '가입하기' })).toBeEnabled();
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('이미 가입된 이메일로 가입하면 로그인으로 가는 단추를 준다', async ({ page }) => {
  const email = uniqueEmail('dupe');
  await openSignup(page, email, PASSWORD);
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole('button', { name: email }).click();
  await page.getByRole('button', { name: '로그아웃' }).click();

  await openSignup(page, email, PASSWORD);
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page.getByText('이미 가입된 이메일입니다. 로그인해 주세요.')).toBeVisible();
  await page.getByRole('button', { name: '로그인으로 이동' }).click();
  await expect(page.getByRole('heading', { name: '로그인' })).toBeVisible();
  await expect(page.getByLabel('이메일')).toHaveValue(email);
});
