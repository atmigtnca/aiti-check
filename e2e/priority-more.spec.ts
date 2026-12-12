import { expect, test } from '@playwright/test';

const LONG = '이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다. 품질에 있어 결정적이다. 일정에 있어 중요하다.';

test('먼저 고칠 문장이 세 곳을 넘으면 나머지를 펼쳐 그 문장 프롬프트를 복사한다', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://127.0.0.1:4179' });
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(LONG);
  await page.getByRole('button', { name: '검사', exact: true }).click();

  const priority = page.getByTestId('priority-sentences');
  await expect(priority).toContainText('걸린 문장 5곳 중 가중치 큰 3곳');
  await expect(priority.locator('.priority-entry')).toHaveCount(5);
  const more = priority.locator('details.priority-more');
  const later = more.locator('.priority-entry');
  await expect(later).toHaveCount(2);
  await expect(later.first()).toBeHidden();

  await more.locator(':scope > summary').click();
  await expect(later.first()).toBeVisible();

  const last = later.last();
  const sentence = (await last.locator('button[title]').getAttribute('title')) ?? '';
  expect(sentence).not.toBe('');
  await last.getByRole('button', { name: /문장만 고치기 프롬프트 복사/ }).click();
  await expect(page.getByText(/번 문장 고치기 프롬프트를 복사했습니다\./)).toBeVisible();
  const prompt = await page.evaluate(() => navigator.clipboard.readText());
  expect(prompt).toContain(`[문장]\n${sentence}`);
  expect(prompt).toContain('1. 고친 문장 하나');
});
