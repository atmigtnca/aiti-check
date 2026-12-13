import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const SHOTS = 'e2e-artifacts';
const TEXT = '이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다.';

interface ControlSize {
  readonly text: string;
  readonly height: number;
  readonly width: number;
  readonly decoration: string;
}

async function controlSizes(page: Page): Promise<ControlSize[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll<HTMLButtonElement>('button')]
      .filter((element) => element.getClientRects().length > 0)
      .map((element) => {
        const style = getComputedStyle(element);
        const box = element.getBoundingClientRect();
        return {
          text: (element.textContent ?? element.getAttribute('aria-label') ?? '').trim().slice(0, 30),
          height: box.height,
          width: box.width,
          decoration: style.textDecorationLine,
        };
      }),
  );
}

function expectButtons(controls: ControlSize[], minimum: number, where: string): void {
  const short = controls.filter((control) => control.height < minimum);
  expect(short, `${where}에서 ${minimum}px보다 낮은 버튼`).toEqual([]);
  const underlined = controls.filter((control) => control.decoration.split(' ').includes('underline'));
  expect(underlined, `${where}에서 밑줄이 그어진 버튼`).toEqual([]);
}

async function signUp(page: Page, email: string): Promise<void> {
  await page.goto('/login');
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일').fill(email);
  await page.getByLabel('비밀번호').fill('secret123');
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/$/);
}

async function openUserMenu(page: Page, email: string): Promise<void> {
  await page.getByRole('button', { name: email }).click();
  await expect(page.getByRole('link', { name: '설정' })).toBeVisible();
}

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('1280px에서 버튼 체계, 앱 헤더 내비, 사용자 메뉴, 토스트가 갖춰진다', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const email = `ui-desktop-${Date.now()}@example.com`;
  await page.setViewportSize({ width: 1280, height: 900 });

  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'AI 티 검사기' })).toBeVisible();
  const nav = page.locator('.primary-nav');
  await expect(nav.getByRole('link')).toHaveCount(3);
  await expect(nav.getByRole('link', { name: '검사', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(nav.getByRole('link', { name: '검사 규칙' })).toBeVisible();
  await expect(nav.getByRole('link', { name: '내 기록', exact: true })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/ui-home-1280.png`, fullPage: true });

  await page.goto('/login');
  await page.screenshot({ path: `${SHOTS}/ui-login-1280.png`, fullPage: true });

  await signUp(page, email);
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.getByTestId('score')).toBeVisible();
  expectButtons(await controlSizes(page), 32, '1280px 검사 결과');
  await page.screenshot({ path: `${SHOTS}/ui-result-1280.png`, fullPage: true });

  await page.getByRole('button', { name: '프롬프트 복사', exact: true }).click();
  await expect(page.getByTestId('toast')).toBeVisible();
  await expect(page.getByTestId('toast')).toContainText('프롬프트를 복사했습니다.');

  await openUserMenu(page, email);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('link', { name: '설정' })).toHaveCount(0);
  await openUserMenu(page, email);
  await page.locator('main').click({ position: { x: 12, y: 12 } });
  await expect(page.getByRole('link', { name: '설정' })).toHaveCount(0);

  await page.getByLabel('저장할 제목').fill('화면 체계 점검');
  await page.getByRole('button', { name: '기록 저장' }).click();
  await expect(page.getByText('저장됨')).toBeVisible();
  await page.getByRole('button', { name: '알림 닫기' }).click();
  await page.getByRole('link', { name: '내 기록', exact: true }).click();
  await expect(page).toHaveURL(/\/me$/);
  await page.screenshot({ path: `${SHOTS}/ui-me-1280.png`, fullPage: true });

  await page.getByRole('link', { name: '검사 규칙' }).click();
  await expect(page.getByRole('heading', { name: '검사 규칙' })).toBeVisible();
  await expect(page.getByRole('link', { name: '검사 규칙' })).toHaveAttribute('aria-current', 'page');
  await page.screenshot({ path: `${SHOTS}/ui-rules-1280.png`, fullPage: true });

  await page.goto('/settings');
  await expect(page.getByRole('heading', { name: '프로필' })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/ui-settings-1280.png`, fullPage: true });
});

test('390px에서 44px 누름 영역, 메뉴 버튼, 헤더 내비, 토스트가 갖춰진다', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const email = `ui-mobile-${Date.now()}@example.com`;
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'AI 티 검사기' })).toBeVisible();
  await expect(page.getByRole('button', { name: '메뉴 열기' })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/ui-home-390.png`, fullPage: true });

  await page.getByRole('button', { name: '메뉴 열기' }).click();
  const mobileNav = page.locator('.mobile-menu nav');
  await expect(mobileNav.getByRole('link')).toHaveCount(3);
  await expect(mobileNav.getByRole('link', { name: '검사', exact: true })).toHaveAttribute('aria-current', 'page');
  await page.getByRole('button', { name: '메뉴 닫기' }).click();

  await page.goto('/login');
  await page.screenshot({ path: `${SHOTS}/ui-login-390.png`, fullPage: true });

  await signUp(page, email);
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.getByTestId('score')).toBeVisible();
  expectButtons(await controlSizes(page), 44, '390px 검사 결과');
  await page.screenshot({ path: `${SHOTS}/ui-result-390.png`, fullPage: true });

  await page.getByRole('button', { name: '프롬프트 복사', exact: true }).click();
  await expect(page.getByTestId('toast')).toBeVisible();

  await page.getByLabel('저장할 제목').fill('좁은 화면 점검');
  await page.getByRole('button', { name: '기록 저장' }).click();
  await expect(page.getByText('저장됨')).toBeVisible();
  await page.getByRole('button', { name: '알림 닫기' }).click();
  await page.getByRole('button', { name: '메뉴 열기' }).click();
  await page.locator('.mobile-menu nav').getByRole('link', { name: '내 기록', exact: true }).click();
  await expect(page).toHaveURL(/\/me$/);
  await expect(page.getByRole('button', { name: '메뉴 열기' })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/ui-me-390.png`, fullPage: true });

  await page.getByRole('button', { name: '메뉴 열기' }).click();
  await page.locator('.mobile-menu nav').getByRole('link', { name: '검사 규칙' }).click();
  await expect(page.getByRole('heading', { name: '검사 규칙' })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/ui-rules-390.png`, fullPage: true });

  await page.getByRole('button', { name: '메뉴 열기' }).click();
  await page.locator('.mobile-menu nav').getByRole('link', { name: '내 기록', exact: true }).click();
  await page.getByRole('button', { name: '메뉴 열기' }).click();
  await page.locator('.mobile-menu').getByRole('link', { name: '설정' }).click();
  await expect(page.getByRole('heading', { name: '프로필' })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/ui-settings-390.png`, fullPage: true });
});
