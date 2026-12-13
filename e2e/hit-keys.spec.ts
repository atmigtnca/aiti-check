import { expect, test } from '@playwright/test';

const TEXT = '이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다.';

test('Alt+↓·Alt+↑로 지적 사이를 옮겨 다니고 입력 중에는 움직이지 않는다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();

  const nav = page.getByTestId('hit-nav');
  await expect(nav).toContainText('지적 6곳');
  await expect(nav.getByRole('button', { name: '다음 지적' })).toHaveAttribute('title', 'Alt+↓');
  await expect(nav.getByRole('button', { name: '이전 지적' })).toHaveAttribute('title', 'Alt+↑');

  await page.keyboard.press('Alt+ArrowDown');
  await expect(nav).toContainText('지적 1/6');
  await expect(page.locator('mark.flash')).toHaveCount(1);

  await page.keyboard.press('Alt+ArrowDown');
  await expect(nav).toContainText('지적 2/6');
  await page.keyboard.press('Alt+ArrowUp');
  await expect(nav).toContainText('지적 1/6');
  await page.keyboard.press('Alt+ArrowUp');
  await expect(nav).toContainText('지적 6/6');

  await page.getByLabel('검사할 글').click();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Alt+ArrowDown');
  await expect(nav).toContainText('지적 6/6');
});
