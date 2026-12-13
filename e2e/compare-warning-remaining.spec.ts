import { expect, test } from '@playwright/test';

const BEFORE = '이 문제에 있어 중요하다. 우리는 매일 노력합니다. 우리는 함께 성장합니다. 우리는 꾸준히 기여합니다. 우리는 크게 발전합니다.';
const AFTER = '우리는 매일 노력합니다. 우리는 함께 성장합니다. 우리는 꾸준히 기여합니다. 우리는 크게 발전합니다.';

test('문장 지적은 없고 문서 경고만 남아도 경고를 알리고 그 프롬프트를 복사한다', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(BEFORE);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await page.getByLabel('고친 글').fill(AFTER);
  await page.getByRole('button', { name: '비교', exact: true }).click();
  await expect(page.getByTestId('compare-result')).toBeVisible();

  const remaining = page.getByTestId('compare-remaining');
  await expect(remaining).toContainText('문장별 지적은 없지만 문서 경고');
  await expect(remaining).toContainText('같은 종결어미 연속');
  await expect(remaining).not.toContainText('남은 AI 티가 없습니다');

  await page.getByRole('button', { name: '남은 곳 프롬프트 복사' }).click();
  await expect(page.getByText('남은 곳 프롬프트를 복사했습니다.')).toBeVisible();
  const prompt = await page.evaluate(() => navigator.clipboard.readText());
  expect(prompt).toContain('[문서 전체]');
  expect(prompt).toContain('같은 종결어미 연속');
  expect(prompt).toContain('위 [문서 전체] 지시만 반영해 고쳐 주세요');
});
