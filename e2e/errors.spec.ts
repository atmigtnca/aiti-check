import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const SHOTS = 'e2e-artifacts';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('문서 조각을 못 불러오면 안내하고 글 검사로 돌아갈 길을 준다', async ({ page }) => {
  await page.route('**/assets/TrustPage-*.js', (route) => route.abort());
  await page.goto('/about');

  const card = page.getByTestId('crash-card');
  await expect(card).toBeVisible();
  await expect(card.getByRole('heading', { name: '화면을 그리지 못했습니다' })).toBeVisible();
  await expect(card).toContainText('저장한 기록과 쓰던 글은 그대로 있습니다');
  await expect(page.getByRole('link', { name: '검사 규칙' })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/17-crash-1280.png`, fullPage: true });

  await page.setViewportSize({ width: 360, height: 800 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await page.screenshot({ path: `${SHOTS}/17-crash-360.png`, fullPage: true });

  await card.getByRole('link', { name: '글 검사로 돌아가기' }).click();
  await expect(page.getByLabel('검사할 글')).toBeVisible();
});

test('처리하지 못한 오류를 위 띠로 알리고 닫을 수 있다', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('crash-notice')).toHaveCount(0);
  const text = '처리하지 못한 오류가 나도 쓰던 글은 남아야 한다.';
  await page.getByLabel('검사할 글').fill(text);

  await page.evaluate(() => {
    void Promise.reject(new Error('unhandled'));
  });

  const notice = page.getByTestId('crash-notice');
  await expect(notice).toBeVisible();
  await expect(notice).toContainText('예상하지 못한 오류가 났습니다');
  await expect(page.getByLabel('검사할 글')).toHaveValue(text);

  await notice.getByRole('button', { name: '닫기' }).click();
  await expect(notice).toHaveCount(0);
});

test('다시 불러오기를 누르면 화면을 새로 연다', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByLabel('검사할 글')).toBeVisible();
  await page.evaluate(() => {
    void Promise.reject(new Error('unhandled'));
  });
  const notice = page.getByTestId('crash-notice');
  await expect(notice).toBeVisible();
  await notice.getByRole('button', { name: '다시 불러오기' }).click();
  await expect(page.getByLabel('검사할 글')).toBeVisible();
  await expect(page.getByTestId('crash-notice')).toHaveCount(0);
});

test('초안 지우고 새로 시작은 브라우저 초안을 비우고 처음 화면으로 간다', async ({ page }) => {
  await page.route('**/assets/TrustPage-*.js', (route) => route.abort());
  await page.goto('/');
  await page.getByLabel('검사할 글').fill('초안에 남아 있던 글입니다.');
  await page.waitForTimeout(600);
  await page.goto('/about');

  const card = page.getByTestId('crash-card');
  await expect(card).toBeVisible();
  await expect(card).toContainText('다시 불러와도 같은 화면에서 멈추면');
  await card.getByRole('button', { name: '초안 지우고 새로 시작' }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByLabel('검사할 글')).toHaveValue('');
  await expect(page.getByText('이전에 쓰던 글을 이어서 불러왔습니다')).toHaveCount(0);
  expect(await page.evaluate(() => window.localStorage.getItem('aiti-check.draft'))).toBeNull();
});
