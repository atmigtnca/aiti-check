import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const SHOTS = 'e2e-artifacts';
const PAGES = ['/', '/login'];
const WIDTHS = [360, 390];

interface Control {
  readonly tag: string;
  readonly label: string;
  readonly width: number;
  readonly height: number;
  readonly fontSize: number;
}

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('360·390px에서 누를 곳은 44px, 입력 글자는 16px 이상이다', async ({ page }) => {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of PAGES) {
      await page.goto(path);
      const controls = await page.evaluate(() => {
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
      expect(controls.length).toBeGreaterThan(0);
      const small = controls.filter((control) => control.height < 44 || control.width < 44);
      expect(small, `${width}px ${path}에서 44px보다 작은 누를 곳`).toEqual([]);
      const fields = controls.filter((control) => ['input', 'textarea', 'select'].includes(control.tag));
      const tinyText = fields.filter((field) => field.fontSize < 16);
      expect(tinyText, `${width}px ${path}에서 16px보다 작은 입력 글자`).toEqual([]);
    }
  }
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  await page.screenshot({ path: `${SHOTS}/17-touch-360.png`, fullPage: true });
});
