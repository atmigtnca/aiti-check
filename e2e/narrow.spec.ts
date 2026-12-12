import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const EMAIL = `narrow-${Date.now()}@example.com`;
const PASSWORD = 'secret123';
const SHOTS = 'e2e-artifacts';
const LONG_LINK = 'https://example.com/보고서/' + '아주긴주소'.repeat(12);
const LONG_WORD = 'a'.repeat(120);
const TEXT = `이 문제에 있어 중요하다. ${LONG_LINK} ${LONG_WORD} 설계에 있어서 핵심이다.`;

test.use({ viewport: { width: 360, height: 800 } });

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

async function expectNoSideScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
}

test('360px 화면에서 검사·목록·상세가 가로로 넘치지 않는다', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://127.0.0.1:4179' });
  await page.goto('/login');
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일').fill(EMAIL);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expectNoSideScroll(page);

  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.getByTestId('score')).toBeVisible();
  await expect(page.getByLabel('고쳐 쓰기 프롬프트')).toBeVisible();
  await expect(page.locator('.highlight')).toContainText(LONG_WORD);
  await expectNoSideScroll(page);
  await page.screenshot({ path: `${SHOTS}/12-narrow-01-checked.png`, fullPage: true });

  await page.getByLabel('저장할 제목').fill('좁은 화면 기록');
  await page.getByLabel('저장할 메모').fill('긴 주소가 든 기록');
  await page.getByRole('button', { name: '기록 저장' }).click();
  await expect(page.getByText('저장됨')).toBeVisible();
  await page.getByRole('link', { name: EMAIL }).click();
  await expect(page).toHaveURL(/\/me$/);
  await expect(page.locator('.record-title')).toHaveText('좁은 화면 기록');
  await expectNoSideScroll(page);
  await page.screenshot({ path: `${SHOTS}/12-narrow-02-list.png`, fullPage: true });

  await page.locator('.record').click();
  await expect(page.getByRole('heading', { name: '좁은 화면 기록' })).toBeVisible();
  await expect(page.locator('.original')).toContainText(LONG_WORD);
  await expectNoSideScroll(page);
  await page.getByText('원문에서 걸린 곳 보기').click();
  await expect(page.locator('.stored-highlight mark').first()).toBeVisible();
  await expectNoSideScroll(page);
  await page.screenshot({ path: `${SHOTS}/12-narrow-03-detail.png`, fullPage: true });
});
