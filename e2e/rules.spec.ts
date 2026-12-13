import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const SHOTS = 'e2e-artifacts';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('규칙 목록을 30개씩 나눠 보여 주고 더 보기로 펼친다', async ({ page }) => {
  await page.goto('/rules');
  await expect(page.getByText('보이는 규칙 258개')).toBeVisible();
  await expect(page.getByText('258개 중 30개 표시')).toBeVisible();
  await expect(page.locator('.rule-list li')).toHaveCount(30);

  await page.getByRole('button', { name: '남은 규칙 228개 더 보기' }).click();
  await expect(page.locator('.rule-list li')).toHaveCount(60);
  await expect(page.getByText('258개 중 60개 표시')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/19-rules-01-more.png`, fullPage: true });

  await page.getByLabel('규칙 찾기').fill('잠재력');
  await expect(page.locator('.rule-list li')).toHaveCount(1);
  await expect(page.getByText('보이는 규칙 1개')).toBeVisible();
  await expect(page.getByRole('button', { name: /더 보기/ })).toHaveCount(0);

  await page.getByLabel('규칙 찾기').fill('');
  await expect(page.locator('.rule-list li')).toHaveCount(30);
  await expect(page.getByText('258개 중 30개 표시')).toBeVisible();
});

test('검사한 글에서 걸린 규칙을 규칙 화면에서 바로 찾는다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('검사할 글').fill('결론적으로 이 정책은 효과적이다. 결론적으로 더 많은 검토가 필요하다. 결론적으로 성과를 얻었다.');
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.getByTestId('score')).toBeVisible();

  await page.getByRole('link', { name: '검사 규칙' }).click();
  await expect(page.getByTestId('live-rule-hits')).toHaveText('지금 검사한 글에서 규칙 2개가 4번 걸렸습니다.');
  const argued = page.locator('.rule-list li').filter({ has: page.getByText('D-1', { exact: true }) });
  await expect(argued).toContainText('내 글 3회');
  const effect = page.locator('.rule-list li').filter({ has: page.getByText('E-1', { exact: true }) });
  await expect(effect).toContainText('내 글 1회');

  await page.getByLabel('걸린 규칙만 보기').check();
  await expect(page.locator('.rule-list li')).toHaveCount(2);
  await expect(page.getByText('보이는 규칙 2개')).toBeVisible();

  await page.getByLabel('걸린 규칙만 보기').uncheck();
  await expect(page.locator('.rule-list li')).toHaveCount(30);
});
