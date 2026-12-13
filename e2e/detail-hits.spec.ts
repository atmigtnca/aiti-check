import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const EMAIL = `detail-hits-${Date.now()}@example.com`;
const PASSWORD = 'secret123';
const SHOTS = 'e2e-artifacts';
const TITLE = '걸린 항목 상세';
const TEXT = '이 문제에 있어 중요하다. 결론적으로 설계에 있어서 핵심이다. 운영에 있어 필요하다.';
const WARNED_EMAIL = `detail-warnings-${Date.now()}@example.com`;
const WARNED_TITLE = '문서 경고 상세';
const WARNED_TEXT = '첫 번째로 본다. 두 번째로 본다. 세 번째로 본다. 네 번째로 본다. 다섯 번째로 본다. 여섯 번째로 본다.';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('기록 상세의 걸린 항목이 처방을 읽히고 원문 형광펜으로 이동한다', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일').fill(EMAIL);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.getByTestId('score')).toBeVisible();
  const scoreLine = await page.locator('.score-line').innerText();
  const hitCount = Number(scoreLine.match(/걸린 곳 (\d+)개/)?.[1] ?? 0);
  expect(hitCount).toBeGreaterThan(0);

  await page.getByLabel('저장할 제목').fill(TITLE);
  await page.getByRole('button', { name: '기록 저장' }).click();
  await expect(page.getByText('저장됨')).toBeVisible();
  await page.getByRole('button', { name: EMAIL }).click();
  await page.getByRole('link', { name: '내 기록', exact: true }).click();
  await page.locator('.record').first().click();
  await expect(page.getByRole('heading', { name: TITLE })).toBeVisible();

  await expect(page.getByRole('heading', { name: '걸린 항목', exact: true })).toBeVisible();
  await expect(page.getByTestId('detail-hit-notice')).toHaveText(`지금 규칙으로 ${hitCount}곳이 걸렸습니다.`);
  const rows = page.locator('.hits li');
  await expect(rows).toHaveCount(hitCount);
  await expect(page.locator('.hits .rx').first()).not.toBeEmpty();
  await expect(rows.first()).toContainText('문장 1');
  await page.screenshot({ path: `${SHOTS}/13-detail-hits-01-record.png`, fullPage: true });

  const marks = page.locator('.stored-highlight');
  await expect(marks.locator('.disclosure-panel')).toBeHidden();
  await page.locator('.hits button.hit-jump').first().click();
  await expect(marks.locator('.disclosure-panel')).toBeVisible();
  await expect(page.locator('.stored-highlight mark').first()).toBeInViewport();
  await expect(page.locator('.stored-highlight .legend')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/13-detail-hits-02-jumped.png`, fullPage: true });

  const groupSummary = page.locator('.rule-groups button.disclosure-trigger');
  await expect(groupSummary).toHaveText(/규칙 \d+가지 \d+곳을 묶어 보기/);
  await groupSummary.click();
  const groupRows = page.locator('.rule-groups li');
  await expect(groupRows.first()).toBeVisible();
  expect(await groupRows.count()).toBeGreaterThan(1);
  await expect(groupRows.first()).toContainText('곳');
  await expect(groupRows.first().locator('.rx')).not.toBeEmpty();
  await page.screenshot({ path: `${SHOTS}/13-detail-hits-03-groups.png`, fullPage: true });

  await page.getByTestId('detail-group-A-3').click();
  await expect(marks.locator('.disclosure-panel')).toBeVisible();
  await expect(page.locator('.stored-highlight mark').first()).toBeInViewport();
});

test('걸린 곳이 없어도 문서 경고를 보여 주고 복사한다', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/login');
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일').fill(WARNED_EMAIL);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByLabel('검사할 글').fill(WARNED_TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.getByTestId('score')).toBeVisible();
  await expect(page.locator('.score-line')).toContainText('걸린 곳 0개');
  await expect(page.locator('.warnings')).toContainText('같은 종결어미 연속');

  await page.getByLabel('저장할 제목').fill(WARNED_TITLE);
  await page.getByRole('button', { name: '기록 저장' }).click();
  await expect(page.getByText('저장됨')).toBeVisible();
  await page.getByRole('button', { name: WARNED_EMAIL }).click();
  await page.getByRole('link', { name: '내 기록', exact: true }).click();
  await page.locator('.record').first().click();
  await expect(page.getByRole('heading', { name: WARNED_TITLE })).toBeVisible();

  await expect(page.getByTestId('detail-hit-notice')).toHaveText('지금 규칙으로 0곳이 걸렸습니다.');
  await expect(page.locator('.hits li')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '문서 경고', exact: true })).toBeVisible();
  await expect(page.getByTestId('detail-warnings')).toContainText('같은 종결어미 연속: 같은 종결어미("본다")가 6문장 연속됩니다. 걸린 문장: 1~6번째.');
  const copy = page.getByRole('button', { name: '걸린 항목 복사' });
  await expect(copy).toBeEnabled();
  await copy.click();
  const digest = await page.evaluate(() => navigator.clipboard.readText());
  expect(digest).toContain('걸린 항목이 없습니다.');
  expect(digest).toContain('문서 경고');
  expect(digest).toContain('처방: 연속된 문장의 끝을 서로 다른 어미로 바꿉니다.');
  await page.screenshot({ path: `${SHOTS}/13-detail-warnings-1280.png`, fullPage: true });
  await page.setViewportSize({ width: 360, height: 720 });
  await expect(page.getByTestId('detail-warnings')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.screenshot({ path: `${SHOTS}/13-detail-warnings-360.png`, fullPage: true });
});
