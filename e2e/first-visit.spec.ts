import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const SHOTS = 'e2e-artifacts';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('첫 방문 화면에 소개 제목이 없고 예시에서 프롬프트까지 세 동작이면 끝난다', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');

  await expect(page.locator('body')).not.toContainText('AI 티가 나는 곳을 짚고');
  await expect(page.locator('.intro')).toHaveCount(0);
  await expect(page.locator('h1')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.screenshot({ path: `${SHOTS}/20-first-360.png`, fullPage: true });

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.screenshot({ path: `${SHOTS}/20-first-1280.png`, fullPage: true });

  await page.getByLabel('검사할 글').fill('이 문제에 있어 중요하다.');
  await expect(page.getByLabel('검사할 글')).toHaveValue('이 문제에 있어 중요하다.');
  await page.getByLabel('검사할 글').fill('');
  await expect(page.getByLabel('검사할 글')).toHaveValue('');

  await page.getByRole('button', { name: '예시 글 넣기' }).click();
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.getByTestId('score')).toBeVisible();
  await page.getByRole('button', { name: '프롬프트 복사', exact: true }).click();
  await expect(page.getByRole('button', { name: '복사됨' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('편집자');
  await page.screenshot({ path: `${SHOTS}/20-first-example.png`, fullPage: true });
});
