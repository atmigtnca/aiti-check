import { expect, test } from '@playwright/test';

test('먼저 고칠 문장에서 그 문장만 고치는 프롬프트를 복사한다', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await page.getByLabel('검사할 글').fill('이 문제에 있어 결론적으로 중요하다. 오늘은 비가 온다.');
  await page.getByRole('button', { name: '검사', exact: true }).click();

  const priority = page.getByTestId('priority-sentences');
  await expect(priority).toContainText('먼저 고칠 문장');
  await expect(priority).toContainText('1번 문장');
  await expect(priority).toContainText('결산·요약 상투구');
  await expect(priority).not.toContainText('가중치');

  await page.getByRole('button', { name: '1번 문장만 고치기 프롬프트 복사' }).click();
  await expect(page.getByText('1번 문장 고치기 프롬프트를 복사했습니다.')).toBeVisible();

  const prompt = await page.evaluate(() => navigator.clipboard.readText());
  expect(prompt).toContain('[원문]\n이 문제에 있어 결론적으로 중요하다.');
  expect(prompt).toContain('"결론적으로" (D-1');
  expect(prompt).toContain('결산 문장을 지우거나');
  expect(prompt).toContain('1. 고친 문장 하나');
  expect(prompt).not.toContain('오늘은 비가 온다.');
  expect(prompt).not.toContain('[문서 전체]');
});

test('문장 프롬프트를 먼저 읽고 고른 대상 AI에 맞게 복사한다', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await page.getByLabel('검사할 글').fill('이 문제에 있어 결론적으로 중요하다. 오늘은 비가 온다.');
  await page.getByRole('button', { name: '검사', exact: true }).click();

  await page.getByLabel('대상').selectOption('Claude');
  await page.getByText('1번 프롬프트 보기').click();
  const preview = page.getByLabel('1번 문장 프롬프트');
  await expect(preview).toBeVisible();
  const text = await preview.inputValue();
  expect(text).toContain('<original>');
  expect(text).toContain('강도: 보통. 표시한 표현을 고치고');
  expect(text).toContain('<original>\n이 문제에 있어 결론적으로 중요하다.\n</original>');
  expect(text).toContain('<revised> 태그 안에 출력합니다');
  expect(text).not.toContain('오늘은 비가 온다.');

  await page.getByLabel('강도').selectOption('가볍게');
  await expect(preview).toHaveValue(/강도: 가볍게\. 표시한 표현만 최소한으로 바꿉니다\./);

  await page.getByRole('button', { name: '1번 프롬프트 복사' }).click();
  await expect(page.getByText('1번 문장 고치기 프롬프트를 복사했습니다.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await preview.inputValue());
});
