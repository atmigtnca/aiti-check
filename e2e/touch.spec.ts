import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const SHOTS = 'e2e-artifacts';
const PAGES = ['/', '/login', '/rules'];
const WIDTHS = [360, 390];
const SAMPLE_TEXT = '또한, 이 결과는 중요하다. 설계에 있어서 핵심이다.';

interface Control {
  readonly tag: string;
  readonly label: string;
  readonly width: number;
  readonly height: number;
  readonly fontSize: number;
}

async function measureTappable(page: Page): Promise<Control[]> {
  await expect(page.locator('button:visible').first()).toBeVisible();
  return page.evaluate(() => {
    const selector =
      'button:not([disabled]), a.button, select, input:not([type="checkbox"]):not([type="hidden"]), textarea';
    return [...document.querySelectorAll<HTMLElement>(selector)]
      .map((element) => ({ element, box: element.getBoundingClientRect() }))
      .filter(({ box }) => box.width > 0 && box.height > 0)
      .map(({ element, box }) => ({
        tag: element.tagName.toLowerCase(),
        label: (element.textContent ?? element.getAttribute('aria-label') ?? element.getAttribute('placeholder') ?? '')
          .trim()
          .slice(0, 24),
        width: box.width,
        height: box.height,
        fontSize: Number.parseFloat(getComputedStyle(element).fontSize),
      }));
  });
}

function expectThumbFriendly(controls: Control[], where: string): void {
  expect(controls.length).toBeGreaterThan(0);
  const small = controls.filter((control) => control.height < 44 || control.width < 44);
  expect(small, `${where}에서 44px보다 작은 누를 곳`).toEqual([]);
  const fields = controls.filter((control) => ['input', 'textarea', 'select'].includes(control.tag));
  const tinyText = fields.filter((field) => field.fontSize < 16);
  expect(tinyText, `${where}에서 16px보다 작은 입력 글자`).toEqual([]);
}

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('360·390px에서 누를 곳은 44px, 입력 글자는 16px 이상이다', async ({ page }) => {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of PAGES) {
      await page.goto(path);
      expectThumbFriendly(await measureTappable(page), `${width}px ${path}`);
    }
  }

  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(SAMPLE_TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.getByTestId('score')).toBeVisible();
  expectThumbFriendly(await measureTappable(page), '360px 검사 결과');
  await page.screenshot({ path: `${SHOTS}/17-touch-360.png`, fullPage: true });
});
