import { expect, test } from '@playwright/test';

test('입력 직후 새로고침해도 쓰던 글이 남는다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('검사할 글').fill('새로고침해도 남아야 하는 문장입니다.');
  await page.reload();
  await expect(page.getByLabel('검사할 글')).toHaveValue('새로고침해도 남아야 하는 문장입니다.');
});

test('탭을 닫는 순간에 쓴 글을 브라우저에 남긴다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('검사할 글').fill('닫는 순간에 남겨야 하는 문장입니다.');
  const stored = await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent('pagehide'));
    return window.localStorage.getItem('aiti-check.draft');
  });
  expect(stored).not.toBeNull();
  expect(JSON.parse(stored ?? '{}').text).toBe('닫는 순간에 남겨야 하는 문장입니다.');
});
