import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const SHOTS = 'e2e-artifacts';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('규칙 목록을 30개씩 나눠 보여 주고 더 보기로 펼친다', async ({ page }) => {
  await page.goto('/rules');
  await expect(page.getByText('보이는 규칙 221개')).toBeVisible();
  await expect(page.getByText('221개 중 30개 표시')).toBeVisible();
  await expect(page.locator('.rule-list li')).toHaveCount(30);

  await page.getByRole('button', { name: '남은 규칙 191개 더 보기' }).click();
  await expect(page.locator('.rule-list li')).toHaveCount(60);
  await expect(page.getByText('221개 중 60개 표시')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/19-rules-01-more.png`, fullPage: true });

  await page.getByLabel('규칙 찾기').fill('잠재력');
  await expect(page.locator('.rule-list li')).toHaveCount(1);
  await expect(page.getByText('보이는 규칙 1개')).toBeVisible();
  await expect(page.getByRole('button', { name: /더 보기/ })).toHaveCount(0);

  await page.getByLabel('규칙 찾기').fill('');
  await expect(page.locator('.rule-list li')).toHaveCount(30);
  await expect(page.getByText('221개 중 30개 표시')).toBeVisible();
});
