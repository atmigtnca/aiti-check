import { expect, test } from '@playwright/test';

const TEXT = '이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다. 이는 매우 중요하다.';

test('점수 상세에 다음 등급까지 고칠 지적 수와 규칙을 보여 준다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await page.locator('.score-detail button.disclosure-trigger').click();

  const plan = page.getByTestId('grade-plan');
  await expect(plan).toBeVisible();
  await expect(plan).toContainText('다음 등급(보통)까지 무거운 지적');
  await expect(plan).not.toContainText('가중치');
  await expect(plan).toContainText('을 고치면 됩니다 — ');
  await expect(plan).toContainText('곳');

  const line = (await plan.textContent()) ?? '';
  const hits = Number(line.match(/지적 (\d+)곳/)?.[1] ?? '0');
  expect(hits).toBeGreaterThan(0);
});
