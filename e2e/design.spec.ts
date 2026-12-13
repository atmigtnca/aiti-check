import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const EMAIL = `design-${Date.now()}@example.com`;
const PASSWORD = 'secret123';
const SHOTS = 'e2e-artifacts';
const TEXT = '이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다.';
const REVISED = '이 문제에서 중요하다. 설계에서 핵심이다. 운영에서 필요하다.';

test.use({ viewport: { width: 1280, height: 900 } });

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('1280px 화면에서 검사·결과·비교·목록·상세·규칙을 살핀다', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: '로그인' })).toBeVisible();
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일').fill(EMAIL);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.getByTestId('score')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/16-design-01-check.png`, fullPage: true });

  await page.getByLabel('고친 글').fill(REVISED);
  await page.getByRole('button', { name: '비교', exact: true }).click();
  await expect(page.getByTestId('compare-result')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/16-design-02-compare.png`, fullPage: true });

  await page.getByLabel('저장할 제목').fill('화면 점검 기록');
  await page.getByRole('button', { name: '기록 저장' }).click();
  await expect(page.getByText('저장됨')).toBeVisible();
  await page.getByRole('button', { name: EMAIL }).click();
  await page.getByRole('link', { name: '내 기록', exact: true }).click();
  await expect(page).toHaveURL(/\/me$/);
  await expect(page.locator('.record-title')).toHaveText('화면 점검 기록');
  await page.screenshot({ path: `${SHOTS}/16-design-03-list.png`, fullPage: true });

  await page.locator('.record').click();
  await expect(page.getByRole('heading', { name: '2차 비교 회차' })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/16-design-04-detail.png`, fullPage: true });

  await page.getByRole('link', { name: '검사 규칙' }).click();
  await expect(page.getByRole('heading', { name: '내 규칙' })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/16-design-05-rules.png`, fullPage: true });

  await page.goto('/');
  await expect(page.getByLabel('검사할 글')).toBeVisible();
  await page.keyboard.press('Tab');
  const focusedOutline = await page.evaluate(() => getComputedStyle(document.activeElement ?? document.body).outlineStyle);
  expect(focusedOutline).toBe('solid');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.locator('.sentence').first()).toBeVisible();
  const motion = await page.evaluate(() => {
    const sentence = document.querySelector('.sentence');
    return sentence ? getComputedStyle(sentence).transitionDuration : '0s';
  });
  expect(motion).toBe('0s');
  await page.screenshot({ path: `${SHOTS}/16-design-06-reduced-motion.png`, fullPage: true });
});
