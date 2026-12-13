import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const SHOTS = 'e2e-artifacts';
const PAGES = [
  { path: '/about', title: '서비스 소개' },
  { path: '/privacy', title: '개인정보 처리방침' },
  { path: '/terms', title: '이용 약관' },
  { path: '/licenses', title: '오픈소스 라이선스' },
];

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('바닥글에서 신뢰 문서로 바로 가고, 주소를 직접 열어도 열린다', async ({ page, request }) => {
  await page.goto('/');
  const footer = page.getByRole('contentinfo');
  await expect(footer).toBeVisible();
  await expect(footer).toContainText('개인정보 처리방침');
  await expect(footer).not.toContainText('서버에 남습니다');

  for (const { path, title } of PAGES) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);

    await footer.getByRole('link', { name: title }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole('heading', { level: 2, name: title })).toBeVisible();
    await expect(page).toHaveTitle(`${title} · AI 티 검사기`);
    await expect(page.getByRole('heading', { level: 1, name: 'AI 티 검사기' })).toHaveCount(1);
    await expect(page.getByRole('contentinfo')).toBeVisible();
  }

  await page.goto('/rules');
  await expect(page.getByRole('contentinfo')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/20-about.png`, fullPage: true });
});

test('점수 해석과 규칙 원본 라이선스를 문서에 적는다', async ({ page }) => {
  await page.goto('/about');
  await expect(page.getByRole('heading', { name: '점수를 읽는 법' })).toBeVisible();
  await expect(page.getByText('AI가 썼을 확률', { exact: false })).toBeVisible();
  await expect(page.getByText('1점 미만이면 낮음', { exact: false })).toBeVisible();

  await page.goto('/licenses');
  const source = page.getByRole('link', { name: '원문' }).first();
  await expect(source).toHaveAttribute('href', 'https://github.com/epoko77-ai/im-not-ai');
  await expect(page.getByText('third_party/im-not-ai/LICENSE', { exact: false })).toBeVisible();
  await expect(page.getByText('Firebase JavaScript SDK')).toBeVisible();
});
