import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const EMAIL = `narrow-${Date.now()}@example.com`;
const PASSWORD = 'secret123';
const SHOTS = 'e2e-artifacts';
const LONG_LINK = 'https://example.com/보고서/' + '아주긴주소'.repeat(12);
const LONG_WORD = 'a'.repeat(120);
const TEXT = `이 문제에 있어 중요하다. ${LONG_LINK} ${LONG_WORD} 설계에 있어서 핵심이다.`;

test.use({ viewport: { width: 360, height: 800 } });

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

async function waitForFirstControl(page: Page) {
  await expect(page.locator('button:visible').first()).toBeVisible();
}

async function expectNoSideScroll(page: Page) {
  await waitForFirstControl(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
}

async function expectTouchTargets(page: Page) {
  await waitForFirstControl(page);
  const small = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('button, select, input:not([type="checkbox"]), a.button')]
      .filter((element) => element.getClientRects().length > 0)
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          control: element.getAttribute('aria-label') ?? element.textContent?.trim().slice(0, 20) ?? element.tagName,
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        };
      })
      .filter((size) => size.width < 44 || size.height < 44),
  );
  expect(small).toEqual([]);
}

test('360px 화면에서 검사·비교·목록·상세·규칙이 가로로 넘치지 않는다', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/login');
  await expectNoSideScroll(page);
  await expectTouchTargets(page);
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일').fill(EMAIL);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expectNoSideScroll(page);
  await expectTouchTargets(page);

  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.getByTestId('score')).toBeVisible();
  await expect(page.getByLabel('고쳐 쓰기 프롬프트')).toBeVisible();
  await expect(page.locator('.highlight')).toContainText(LONG_WORD);
  await expectNoSideScroll(page);
  await expectTouchTargets(page);
  expect(await page.evaluate(() => {
    const list = document.querySelector('.hits');
    return list ? list.scrollHeight - list.clientHeight : 0;
  })).toBeLessThanOrEqual(1);
  await page.screenshot({ path: `${SHOTS}/12-narrow-01-checked.png`, fullPage: true });

  await page.getByLabel('고친 글').fill('이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다.');
  await page.getByRole('button', { name: '비교', exact: true }).click();
  await expect(page.getByTestId('compare-result')).toBeVisible();
  await page.locator('.compare-highlight button.disclosure-trigger').click();
  await expect(page.locator('.compare-highlight mark').first()).toBeVisible();
  await expectNoSideScroll(page);
  await page.screenshot({ path: `${SHOTS}/12-narrow-01b-compared.png`, fullPage: true });

  await page.getByLabel('저장할 제목').fill('좁은 화면 기록');
  await page.getByLabel('저장할 메모').fill('긴 주소가 든 기록');
  await page.getByRole('button', { name: '기록 저장' }).click();
  await expect(page.getByText('저장됨')).toBeVisible();
  await page.getByRole('button', { name: '메뉴 열기' }).click();
  await page.getByRole('link', { name: '내 기록', exact: true }).click();
  await expect(page).toHaveURL(/\/me$/);
  await expect(page.locator('.record-title')).toHaveText('좁은 화면 기록');
  await expectNoSideScroll(page);
  await expectTouchTargets(page);
  await page.screenshot({ path: `${SHOTS}/12-narrow-02-list.png`, fullPage: true });

  await page.locator('.record').click();
  await expect(page.getByRole('heading', { name: '좁은 화면 기록' })).toBeVisible();
  await expect(page.locator('.original')).toContainText(LONG_WORD);
  await expectNoSideScroll(page);
  await page.getByText('원문에서 걸린 곳 보기').click();
  await expect(page.locator('.stored-highlight mark').first()).toBeVisible();
  await expectNoSideScroll(page);
  await expectTouchTargets(page);
  await page.screenshot({ path: `${SHOTS}/12-narrow-03-detail.png`, fullPage: true });

  await page.goto('/rules');
  await expect(page.getByRole('heading', { name: '검사 규칙' })).toBeVisible();
  await expect(page.locator('.rule-list li')).toHaveCount(30);
  await expectNoSideScroll(page);
  await page.getByLabel('규칙 찾기').fill('A-3');
  await expect(page.locator('.rule-list li').first()).toContainText('A-3');
  await expectNoSideScroll(page);
  await expectTouchTargets(page);
  await page.screenshot({ path: `${SHOTS}/12-narrow-04-rules.png`, fullPage: true });
});

test.describe('390px 화면', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('첫 화면에서 검사와 프롬프트 복사를 엄지로 할 수 있다', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/');
    await waitForFirstControl(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await expectTouchTargets(page);
    await page.getByRole('button', { name: '예시 글 넣기' }).click();
    await expectTouchTargets(page);
    await page.getByRole('button', { name: '검사', exact: true }).click();
    await expect(page.getByTestId('score')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    const filterRight = await page.getByTestId('hit-filter').evaluate((element) => element.getBoundingClientRect().right);
    expect(filterRight).toBeLessThanOrEqual(390);
    const selectRights = await page.locator('.hit-filter select').evaluateAll((elements) =>
      elements.map((element) => element.getBoundingClientRect().right),
    );
    for (const right of selectRights) expect(right).toBeLessThanOrEqual(390);
    await expectTouchTargets(page);
    await page.getByRole('button', { name: '프롬프트 복사', exact: true }).click();
    await expect(page.getByRole('button', { name: '복사됨' })).toBeVisible();
    await expect(page.getByText('프롬프트를 복사했습니다.')).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/12-narrow-05-390.png`, fullPage: true });
  });
});
