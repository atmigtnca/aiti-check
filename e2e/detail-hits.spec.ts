import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const EMAIL = `detail-hits-${Date.now()}@example.com`;
const PASSWORD = 'secret123';
const SHOTS = 'e2e-artifacts';
const TITLE = '걸린 항목 상세';
const TEXT = '이 문제에 있어 중요하다. 결론적으로 설계에 있어서 핵심이다. 운영에 있어 필요하다.';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('기록 상세의 걸린 항목이 처방을 읽히고 원문 형광펜으로 이동한다', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일').fill(EMAIL);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.getByTestId('score')).toBeVisible();
  const scoreLine = await page.locator('.score-line').innerText();
  const hitCount = Number(scoreLine.match(/걸린 곳 (\d+)개/)?.[1] ?? 0);
  expect(hitCount).toBeGreaterThan(0);

  await page.getByLabel('저장할 제목').fill(TITLE);
  await page.getByRole('button', { name: '기록 저장' }).click();
  await expect(page.getByText('저장됨')).toBeVisible();
  await page.getByRole('link', { name: EMAIL }).click();
  await page.locator('.record').first().click();
  await expect(page.getByRole('heading', { name: TITLE })).toBeVisible();

  await expect(page.getByRole('heading', { name: '걸린 항목', exact: true })).toBeVisible();
  await expect(page.getByTestId('detail-hit-notice')).toHaveText(`지금 규칙으로 ${hitCount}곳이 걸렸습니다.`);
  const rows = page.locator('.hits li');
  await expect(rows).toHaveCount(hitCount);
  await expect(page.locator('.hits .rx').first()).not.toBeEmpty();
  await expect(rows.first()).toContainText('문장 1');
  await page.screenshot({ path: `${SHOTS}/13-detail-hits-01-record.png`, fullPage: true });

  const marks = page.locator('details.stored-highlight');
  await expect(marks).not.toHaveAttribute('open', '');
  await page.locator('.hits button.link').first().click();
  await expect(marks).toHaveAttribute('open', '');
  await expect(page.locator('.stored-highlight mark').first()).toBeInViewport();
  await expect(page.locator('.stored-highlight .legend')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/13-detail-hits-02-jumped.png`, fullPage: true });
});
