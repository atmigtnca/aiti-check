import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const SHOTS = 'e2e-artifacts';
const TEXT = '이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다. 이는 매우 중요하다.';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('점수 상세에 규칙별 감점, 고친 뒤 점수, 함께 고친 점수를 보여 준다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await page.locator('.score-detail button.disclosure-trigger').click();

  const impacts = page.getByTestId('score-impact');
  await expect(impacts).toBeVisible();
  await expect(impacts).toContainText('"~에 있어(서)"');
  await expect(impacts).not.toContainText('A-3');
  await expect(impacts).toContainText('3곳');
  await expect(impacts.locator('li').first()).toContainText('모두 고치면');
  await expect(impacts.locator('li').first()).toContainText('지금보다');
  await expect(page.getByTestId('score-impact-combined')).toContainText('한꺼번에 고치면');
  await page.screenshot({ path: `${SHOTS}/24-score-impact-01-detail.png`, fullPage: true });
});
