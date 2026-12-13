import { expect, test, type Page } from '@playwright/test';

const TEXT = '이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다.';
const BANNED = ['서버에 남습니다', '서버로 보내지', '브라우저 안에서만', '로그인 없이 쓸 수', '가중치', '보이는 규칙'] as const;

async function expectClean(page: Page, ruleNumber: boolean): Promise<void> {
  await expect(page.locator('button:visible').first()).toBeVisible();
  const text = await page.locator('body').innerText();
  for (const phrase of BANNED) expect(text, phrase).not.toContain(phrase);
  expect(text).not.toMatch(/\bS[123]\b/);
  if (ruleNumber) expect(text).not.toMatch(/\b[A-Z]{1,4}-\d{1,3}\b/);
}

test('화면에 행동을 바꾸지 않는 안심 문구와 내부 수치가 다시 들어오지 않는다', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  await page.goto('/');
  await expectClean(page, true);
  expect(await page.locator('body').innerText()).not.toContain('저장 한도');

  await page.goto('/login');
  await expectClean(page, true);

  await page.goto('/rules');
  await expectClean(page, false);

  await page.goto('/login');
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일').fill(`ui-copy-${Date.now()}@example.com`);
  await page.getByLabel('비밀번호').fill('secret123');
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.getByTestId('score')).toBeVisible();
  await page.locator('.score-detail button.disclosure-trigger').click();
  await expectClean(page, true);

  await page.getByLabel('저장할 제목').fill('문구 점검 기록');
  await page.getByRole('button', { name: '기록 저장' }).click();
  await expect(page.getByText('저장됨')).toBeVisible();

  await page.goto('/me');
  await expectClean(page, true);
  await page.locator('.record').first().click();
  await expect(page.getByRole('heading', { name: '문구 점검 기록' })).toBeVisible();
  await expectClean(page, true);

  await page.goto('/privacy');
  await expect(page.locator('button:visible').first()).toBeVisible();
  const privacy = await page.locator('body').innerText();
  expect(privacy).toContain('저장을 누르기 전에는 서버로 가지 않는다');
  expect(privacy).toContain('서버로 전송되지 않습니다');
});
