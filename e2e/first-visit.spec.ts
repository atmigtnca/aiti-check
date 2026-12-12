import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const SHOTS = 'e2e-artifacts';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('첫 방문 화면이 세 단계와 개인정보 안내를 보이고 예시에서 프롬프트까지 세 동작이면 끝난다', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://127.0.0.1:4179' });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');

  const intro = page.locator('.intro');
  await expect(intro.getByRole('heading', { name: /고칠 프롬프트/ })).toBeVisible();
  await expect(intro.locator('li')).toHaveCount(3);
  await expect(intro.locator('li').nth(0)).toContainText('붙여넣기');
  await expect(intro.locator('li').nth(1)).toContainText('검사');
  await expect(intro.locator('li').nth(2)).toContainText('프롬프트 복사');
  await expect(intro).toContainText('브라우저 안에서만');
  await expect(intro).toContainText('서버로 보내지 않습니다');
  await expect(page.locator('h1')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.screenshot({ path: `${SHOTS}/20-first-360.png`, fullPage: true });

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.screenshot({ path: `${SHOTS}/20-first-1280.png`, fullPage: true });

  await page.getByLabel('검사할 글').fill('이 문제에 있어 중요하다.');
  await expect(intro).toHaveCount(0);
  await page.getByLabel('검사할 글').fill('');
  await expect(intro).toBeVisible();

  await page.getByRole('button', { name: '예시 글 넣기' }).click();
  await expect(intro).toHaveCount(0);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.getByTestId('score')).toBeVisible();
  await page.getByRole('button', { name: '복사', exact: true }).click();
  await expect(page.getByRole('button', { name: '복사됨' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('편집자');
  await page.screenshot({ path: `${SHOTS}/20-first-example.png`, fullPage: true });
});
