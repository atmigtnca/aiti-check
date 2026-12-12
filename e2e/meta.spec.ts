import { expect, test } from '@playwright/test';

test('검색과 공유에 필요한 머리말과 정적 파일을 제공한다', async ({ page, request }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('AI 티 검사기');

  expect(await page.locator('meta[name="description"]').getAttribute('content')).toContain('AI 티를 규칙으로 찾아');
  expect(await page.locator('meta[name="viewport"]').getAttribute('content')).toContain('width=device-width');
  expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toBe('https://aiti.atmigtnca.dev/');
  expect(await page.locator('meta[property="og:type"]').getAttribute('content')).toBe('website');
  expect(await page.locator('meta[property="og:url"]').getAttribute('content')).toBe('https://aiti.atmigtnca.dev/');
  expect(await page.locator('meta[property="og:locale"]').getAttribute('content')).toBe('ko_KR');

  const shareImage = 'https://aiti.atmigtnca.dev/og-image.png';
  expect(await page.locator('meta[property="og:image"]').getAttribute('content')).toBe(shareImage);
  expect(await page.locator('meta[property="og:image:width"]').getAttribute('content')).toBe('1200');
  expect(await page.locator('meta[property="og:image:height"]').getAttribute('content')).toBe('630');
  expect(await page.locator('meta[property="og:image:alt"]').getAttribute('content')).toContain('AI 티 검사기');
  expect(await page.locator('meta[name="twitter:card"]').getAttribute('content')).toBe('summary_large_image');
  expect(await page.locator('meta[name="twitter:image"]').getAttribute('content')).toBe(shareImage);

  const imageResponse = await request.get('/og-image.png');
  expect(imageResponse.ok()).toBe(true);
  expect(imageResponse.headers()['content-type']).toContain('image/png');
  const imageBytes = await imageResponse.body();
  expect(imageBytes.subarray(1, 4).toString('latin1')).toBe('PNG');
  expect(imageBytes.length).toBeGreaterThan(10_000);

  const icon = await page.locator('link[rel="icon"]').getAttribute('href');
  const iconResponse = await request.get(icon ?? '/favicon.svg');
  expect(iconResponse.ok()).toBe(true);
  expect(iconResponse.headers()['content-type']).toContain('image/svg+xml');

  const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
  const manifestResponse = await request.get(manifestHref ?? '/manifest.webmanifest');
  expect(manifestResponse.ok()).toBe(true);
  const manifest = (await manifestResponse.json()) as { name: string; lang: string; start_url: string; icons: { src: string }[] };
  expect(manifest.name).toBe('AI 티 검사기');
  expect(manifest.lang).toBe('ko');
  expect(manifest.start_url).toBe('/');
  expect(manifest.icons[0]?.src).toBe('/favicon.svg');

  const robots = await request.get('/robots.txt');
  expect(robots.ok()).toBe(true);
  expect(await robots.text()).toContain('Sitemap: https://aiti.atmigtnca.dev/sitemap.xml');

  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.ok()).toBe(true);
  const sitemapText = await sitemap.text();
  expect(sitemapText).toContain('<loc>https://aiti.atmigtnca.dev/</loc>');
  expect(sitemapText).toContain('<loc>https://aiti.atmigtnca.dev/rules</loc>');
});
