import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const EMAIL = `archive-${Date.now()}@example.com`;
const PASSWORD = 'secret123';
const SHOTS = 'e2e-artifacts';
const TEXT = '이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다.';
const TITLE = '보관할 검사 기록';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('기록을 보관하면 수정을 막고 복제·삭제만 남긴다', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일').fill(EMAIL);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await page.getByLabel('저장할 제목').fill(TITLE);
  await page.getByRole('button', { name: '기록 저장' }).click();
  await expect(page.getByText('저장됨')).toBeVisible();
  await page.getByRole('button', { name: EMAIL }).click();
  await page.getByRole('link', { name: '내 기록', exact: true }).click();
  await expect(page.locator('.record-title')).toHaveText(TITLE);
  await expect(page.locator('.record-archived')).toHaveCount(0);

  await page.locator('.record').click();
  await expect(page.getByRole('button', { name: '보관', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '보관', exact: true }).click();
  await expect(page.getByRole('group', { name: '보관 확인' })).toContainText('삭제와 복제만 됩니다');
  await page.screenshot({ path: `${SHOTS}/11-archive-01-confirm.png`, fullPage: true });

  await page.getByRole('group', { name: '보관 확인' }).getByRole('button', { name: '보관', exact: true }).click();
  await expect(page.getByRole('heading', { name: `${TITLE} 보관됨` })).toBeVisible();
  await expect(page.getByText('보관한 기록은 제목·메모를 바꿀 수 없습니다.')).toBeVisible();
  await expect(page.getByLabel('제목')).toHaveCount(0);
  await expect(page.getByRole('button', { name: '복제' })).toBeVisible();
  await expect(page.getByRole('button', { name: '삭제', exact: true })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/11-archive-02-archived.png`, fullPage: true });

  await page.reload();
  await expect(page.getByRole('heading', { name: `${TITLE} 보관됨` })).toBeVisible();
  await expect(page.getByLabel('제목')).toHaveCount(0);

  await page.getByRole('button', { name: '복제' }).click();
  await expect(page.getByRole('heading', { name: `${TITLE} 복사` })).toBeVisible();
  await expect(page.getByLabel('제목')).toHaveValue(`${TITLE} 복사`);
  await page.screenshot({ path: `${SHOTS}/11-archive-03-copied.png`, fullPage: true });

  await page.getByRole('link', { name: '목록으로' }).click();
  await expect(page.locator('.record')).toHaveCount(2);
  await expect(page.locator('.record-archived')).toHaveCount(1);
  await page.screenshot({ path: `${SHOTS}/11-archive-04-list.png`, fullPage: true });
});
