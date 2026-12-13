import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const SHOTS = 'e2e-artifacts';
const EMAIL = `look-${Date.now()}@example.com`;
const PASSWORD = 'secret123';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('내 기록에 계정 관리가 없고 설정에 비밀번호 변경과 계정 삭제가 있으며 글꼴과 바탕이 Pretendard 흰색이다', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/login');
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일').fill(EMAIL);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByLabel('검사할 글').fill('이 문제에 있어 중요하다. 설계에 있어서 핵심이다.');
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.getByTestId('score')).toBeVisible();
  await page.getByLabel('저장할 제목').fill('look 점검 기록');
  await page.getByRole('button', { name: '기록 저장' }).click();
  await expect(page.getByText('저장됨')).toBeVisible();

  await page.goto('/me');
  const meText = await page.locator('body').innerText();
  expect(meText).not.toContain('비밀번호 변경');
  expect(meText).not.toContain('계정 삭제');
  await page.screenshot({ path: `${SHOTS}/look-me-1280.png`, fullPage: true });

  await page.getByRole('button', { name: EMAIL }).click();
  const settingsLink = page.getByRole('link', { name: '설정' });
  await expect(settingsLink).toBeVisible();
  const iconPath = await settingsLink.locator('svg path').first().getAttribute('d');
  expect(iconPath).not.toContain('M12 2v3M12 19v3');
  expect(iconPath).toContain('Z');
  await expect(settingsLink.locator('svg circle')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(settingsLink).toHaveCount(0);

  await page.goto('/settings');
  await expect(page.getByRole('heading', { name: '설정' })).toBeVisible();
  await expect(page.getByLabel('지금 비밀번호')).toBeVisible();
  await expect(page.getByLabel('새 비밀번호', { exact: true })).toBeVisible();
  await expect(page.getByLabel('새 비밀번호 확인')).toBeVisible();
  await expect(page.getByRole('button', { name: '계정 삭제' })).toBeVisible();
  await page.getByRole('button', { name: '계정 삭제' }).click();
  await expect(page.getByText('기록 1개와 내가 만든 규칙이 함께 지워지고', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: '취소', exact: true }).click();
  await expect(page.getByRole('button', { name: '계정 삭제' })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/look-settings-1280.png`, fullPage: true });

  for (const path of ['/', '/settings']) {
    await page.goto(path);
    await page.waitForFunction(() => document.fonts.check('16px "Pretendard"'));
    const fontFamily = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
    expect(fontFamily.split(',')[0]?.trim().replace(/"/g, '')).toBe('Pretendard');
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(255, 255, 255)');
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.locator('body')).not.toContainText('AI 티가 나는 곳을 짚고');
  await page.screenshot({ path: `${SHOTS}/look-check-390.png`, fullPage: true });
});
