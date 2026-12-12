import { expect, test } from '@playwright/test';

test('먼저 고칠 문장에서 그 문장만 고치는 프롬프트를 복사한다', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://127.0.0.1:4179' });
  await page.goto('/');
  await page.getByLabel('검사할 글').fill('이 문제에 있어 결론적으로 중요하다. 오늘은 비가 온다.');
  await page.getByRole('button', { name: '검사', exact: true }).click();

  const priority = page.getByTestId('priority-sentences');
  await expect(priority).toContainText('먼저 고칠 문장');
  await expect(priority).toContainText('1번 · 가중치');

  await page.getByRole('button', { name: '1번 문장만 고치기 프롬프트 복사' }).click();
  await expect(page.getByText('1번 문장 고치기 프롬프트를 복사했습니다.')).toBeVisible();

  const prompt = await page.evaluate(() => navigator.clipboard.readText());
  expect(prompt).toContain('[문장]\n이 문제에 있어 결론적으로 중요하다.');
  expect(prompt).toContain('"결론적으로" (D-1');
  expect(prompt).toContain('결산 문장을 지우거나');
  expect(prompt).toContain('1. 고친 문장 하나');
  expect(prompt).not.toContain('오늘은 비가 온다.');
  expect(prompt).not.toContain('[문서 전체]');
});
