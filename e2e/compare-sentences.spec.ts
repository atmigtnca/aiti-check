import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const SHOTS = 'e2e-artifacts';
const BEFORE = '이 문제에 있어 중요하다. 운영은 안정적이다. 사용자는 만족한다.';
const AFTER = '이 문제에서 중요하다. 운영은 안정적이다. 사용자는 만족한다.';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('바뀐 문장을 원문과 나란히 보여 주고 그대로인 문장은 세기만 한다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(BEFORE);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await page.getByLabel('고친 글').fill(AFTER);
  await page.getByRole('button', { name: '비교', exact: true }).click();
  await expect(page.getByTestId('compare-result')).toBeVisible();

  const details = page.getByTestId('compare-sentences');
  await expect(details).toBeVisible();
  const trigger = details.locator('button.disclosure-trigger');
  await expect(trigger).toContainText('바뀐 문장 1개');
  await expect(trigger).toContainText('그대로 2개');
  await trigger.click();
  const changed = page.getByTestId('sentence-diff-1');
  await expect(changed).toContainText('원문 · 이 문제에 있어 중요하다.');
  await expect(changed).toContainText('고친 글 · 이 문제에서 중요하다.');
  await expect(changed).toContainText('문장 1 · 변경률');
  await expect(page.locator('[data-testid^="sentence-diff-"]')).toHaveCount(1);
  await page.screenshot({ path: `${SHOTS}/22-compare-sentences.png`, fullPage: true });
});

test('고친 글이 원문과 같으면 문장별 보기를 띄우지 않는다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(BEFORE);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await page.getByLabel('고친 글').fill(BEFORE);
  await page.getByRole('button', { name: '비교', exact: true }).click();
  await expect(page.getByTestId('compare-result')).toBeVisible();
  await expect(page.getByTestId('compare-sentences')).toHaveCount(0);
});
