import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const EMAIL = `rounds-${Date.now()}@example.com`;
const PASSWORD = 'secret123';
const SHOTS = 'e2e-artifacts';
const TEXT = '이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다.';
const TITLE = '회차 기록';
const FIRST = '이 문제에서 중요하다. 설계에서 핵심이다. 운영에서 필요하다.';
const SECOND = '이 문제는 중요하다. 설계가 핵심이다.';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('비교 결과를 그 기록의 2차 회차로 저장하고 다시 본다', async ({ page }) => {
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
  await expect(page.getByText('아직 저장한 회차가 없습니다.')).toBeVisible();

  await page.getByLabel('2차 비교할 고친 글').fill(FIRST);
  await expect(page.getByTestId('round-preview')).toContainText('변경률');
  await page.getByRole('button', { name: '회차로 저장' }).click();
  await expect(page.getByText('2차 비교를 회차로 저장했습니다.')).toBeVisible();
  await expect(page.locator('.rounds li').first()).toContainText('1회차');
  await expect(page.getByLabel('2차 비교할 고친 글')).toHaveValue('');
  await page.screenshot({ path: `${SHOTS}/15-rounds-01-saved.png`, fullPage: true });

  await page.reload();
  await expect(page.locator('.rounds li')).toHaveCount(1);
  await expect(page.locator('.rounds li').first()).toContainText('1회차');

  await page.getByLabel('2차 비교할 고친 글').fill(SECOND);
  await page.getByRole('button', { name: '회차로 저장' }).click();
  await expect(page.locator('.rounds li')).toHaveCount(2);
  await expect(page.locator('.rounds li').nth(1)).toContainText('2회차');
  await expect(page.getByTestId('round-trend')).toContainText('회차 2개');
  await expect(page.getByTestId('round-trend')).toContainText('가장 낮은 점수는');
  await expect(page.getByTestId('round-trend')).toContainText('마지막 회차에는 지금 규칙으로 걸린 곳이 없습니다');
  await page.getByText('고친 글 보기').first().click();
  await expect(page.locator('.rounds .original').first()).toHaveText(FIRST);
  await page.screenshot({ path: `${SHOTS}/15-rounds-02-two.png`, fullPage: true });

  await page.getByLabel('2차 비교할 고친 글').fill(TEXT);
  await page.getByRole('button', { name: '회차로 저장' }).click();
  await expect(page.locator('.rounds li')).toHaveCount(3);
  await expect(page.getByTestId('round-trend')).toContainText('회차 3개');
  await expect(page.getByTestId('round-trend')).toContainText('늘었습니다');
  await expect(page.getByTestId('round-trend')).toContainText(/곳이 남았습니다: "~에 있어/);
  await expect(page.getByTestId('round-trend')).not.toContainText('A-3');
  await page.screenshot({ path: `${SHOTS}/15-rounds-03-trend.png`, fullPage: true });

  await page.getByRole('button', { name: '3회차 삭제' }).click();
  const confirm = page.getByRole('group', { name: '3회차 삭제 확인' });
  await expect(confirm).toContainText('되돌릴 수 없습니다');
  await confirm.getByRole('button', { name: '취소' }).click();
  await expect(page.locator('.rounds li')).toHaveCount(3);

  await page.getByRole('button', { name: '3회차 삭제' }).click();
  await page
    .getByRole('group', { name: '3회차 삭제 확인' })
    .getByRole('button', { name: '삭제' })
    .click();
  await expect(page.getByText('회차를 지웠습니다. 추이와 개선 횟수에서 빠졌습니다.')).toBeVisible();
  await expect(page.locator('.rounds li')).toHaveCount(2);
  await expect(page.getByTestId('round-trend')).toContainText('회차 2개');
  await page.reload();
  await expect(page.locator('.rounds li')).toHaveCount(2);
});
