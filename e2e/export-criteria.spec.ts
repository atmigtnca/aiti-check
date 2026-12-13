import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const EMAIL = `export-criteria-${Date.now()}@example.com`;
const PASSWORD = 'secret123';
const TEXT = '이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다.';
const TITLE = '조건 줄 확인 기록';

test('내려받은 목록 머리에 지금 고른 조건이 함께 바뀐다', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일').fill(EMAIL);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByLabel('장르').selectOption('논문');
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.getByTestId('score')).toBeVisible();
  await page.getByLabel('저장할 제목').fill(TITLE);
  await page.getByRole('button', { name: '기록 저장' }).click();
  await expect(page.getByText('저장됨')).toBeVisible();

  await page.goto('/me');
  await expect(page.locator('.records li')).toHaveCount(1);
  const first = page.waitForEvent('download');
  await page.getByRole('button', { name: '목록 내려받기' }).click();
  const firstFile = readFileSync((await (await first).path())!, 'utf8');
  expect(firstFile).toContain('- 조건: 조건 없음 · 정렬 최신순');
  expect(firstFile).toContain(TITLE);

  await page.getByLabel('장르').selectOption('논문');
  await expect(page.locator('.records li')).toHaveCount(1);
  const second = page.waitForEvent('download');
  await page.getByRole('button', { name: '목록 내려받기' }).click();
  const secondFile = readFileSync((await (await second).path())!, 'utf8');
  expect(secondFile).toContain('- 조건: 장르 논문 · 정렬 최신순');
  expect(secondFile).not.toContain('조건 없음');

  await page.getByLabel('정렬').selectOption('title');
  const third = page.waitForEvent('download');
  await page.getByRole('button', { name: '목록 내려받기' }).click();
  const thirdFile = readFileSync((await (await third).path())!, 'utf8');
  expect(thirdFile).toContain('- 조건: 장르 논문 · 정렬 제목순');
});
