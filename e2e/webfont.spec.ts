import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 } });

test('직접 보내는 웹폰트로 그린 첫 화면과 검사 결과가 390px에서 넘지 않는다', async ({ page }) => {
  const fontResponses: { origin: string; pathname: string; status: number }[] = [];
  page.on('response', (response) => {
    const url = new URL(response.url());
    if (url.pathname.startsWith('/fonts/')) {
      fontResponses.push({ origin: url.origin, pathname: url.pathname, status: response.status() });
    }
  });

  await page.goto('/');
  await page.waitForFunction(() => document.fonts.check('16px "NanumSquareRound"'));
  await page.waitForFunction(() => document.fonts.check('700 16px "NanumSquareRound"'));
  await page.waitForFunction(() => document.fonts.check('16px "AitiMyeongjo"'));
  await page.waitForFunction(() => document.fonts.check('700 16px "AitiMyeongjo"'));
  await page.evaluate(() => document.fonts.ready);

  const loadedFaces = await page.evaluate(() => {
    let count = 0;
    document.fonts.forEach((face) => {
      if (face.status === 'loaded' && (face.family.includes('NanumSquareRound') || face.family.includes('AitiMyeongjo'))) {
        count += 1;
      }
    });
    return count;
  });
  expect(loadedFaces).toBeGreaterThanOrEqual(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  await page.getByRole('button', { name: '예시 글 넣기' }).click();
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.getByTestId('score')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  expect(fontResponses.length).toBeGreaterThanOrEqual(1);
  const ownOrigin = new URL(page.url()).origin;
  for (const response of fontResponses) {
    expect(response.origin).toBe(ownOrigin);
    expect(response.pathname).toMatch(/^\/fonts\/[^/]+\.woff2$/);
    expect(response.status).toBe(200);
  }
});
