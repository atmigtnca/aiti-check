import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const EMAIL = `round-sentences-${Date.now()}@example.com`;
const PASSWORD = 'secret123';
const SHOTS = 'e2e-artifacts';
const TEXT = '이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다.';
const TITLE = '회차 문장 기록';
const FIRST = '이 문제에서 중요하다. 설계에서 핵심이다. 운영에 있어 필요하다.';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('회차마다 원문에서 달라진 문장을 확인하고 접는다', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일').fill(EMAIL);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await page.getByLabel('저장할 제목').fill(TITLE);
  await page.getByRole('button', { name: '기록 저장' }).click();
  await expect(page.getByText('저장됨')).toBeVisible();
  await page.getByRole('button', { name: EMAIL }).click();
  await page.getByRole('link', { name: '내 기록', exact: true }).click();
  await page.locator('.record').click();
  await expect(page.getByRole('heading', { name: '2차 비교 회차' })).toBeVisible();

  await page.getByLabel('2차 비교할 고친 글').fill(FIRST);
  await page.getByRole('button', { name: '회차로 저장' }).click();
  await expect(page.locator('.rounds li')).toHaveCount(1);

  const toggle = page.getByRole('button', { name: '1회차 달라진 문장 보기' });
  await expect(page.getByTestId('round-changes-1')).toContainText('바뀐 문장 2개');
  await expect(page.getByTestId('round-changes-1')).toContainText('그대로 1개');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByTestId('round-sentence-1')).toHaveCount(0);

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByTestId('round-sentence-1')).toContainText('원문 · 이 문제에 있어 중요하다.');
  await expect(page.getByTestId('round-sentence-1')).toContainText('고친 글 · 이 문제에서 중요하다.');
  await expect(page.getByTestId('round-sentence-1')).toContainText(/문장 1 · 변경률 \d+%/);
  await expect(page.getByTestId('round-sentence-2')).toContainText('설계에서 핵심이다.');
  await page.screenshot({ path: `${SHOTS}/78-round-sentences-01-open.png`, fullPage: true });

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByTestId('round-sentence-1')).toHaveCount(0);

  await page.getByLabel('2차 비교할 고친 글').fill(TEXT);
  await page.getByRole('button', { name: '회차로 저장' }).click();
  await expect(page.locator('.rounds li')).toHaveCount(2);
  await expect(page.locator('.rounds li').nth(1)).toContainText('2회차는 원문과 문장이 같습니다.');

  await page.setViewportSize({ width: 360, height: 800 });
  await page.getByRole('button', { name: '1회차 달라진 문장 보기' }).click();
  await expect(page.getByTestId('round-sentence-2')).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await page.screenshot({ path: `${SHOTS}/78-round-sentences-02-360.png`, fullPage: true });
});
