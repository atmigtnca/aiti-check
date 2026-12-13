import { mkdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const EMAIL = `history-${Date.now()}@example.com`;
const PASSWORD = 'secret123';
const SHOTS = 'e2e-artifacts';
const TEXT = '이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다.';
const DEFAULT_TITLE = [...TEXT.trim()].slice(0, 30).join('');
const EDITED_TITLE = '수정된 제목';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('글 검사, 저장, 목록·새로고침 유지, 제목 수정, 삭제', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/login');
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일').fill(EMAIL);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사' }).click();
  await expect(page.getByTestId('score')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/10-history-01-checked.png`, fullPage: true });

  const offlineNote = page.getByText('연결이 끊겨 있습니다. 연결이 돌아오면 기록을 저장할 수 있습니다.');
  await context.setOffline(true);
  await expect(offlineNote).toBeVisible();
  await expect(page.getByRole('button', { name: '기록 저장' })).toBeDisabled();
  await context.setOffline(false);
  await expect(offlineNote).toHaveCount(0);
  await expect(page.getByRole('button', { name: '기록 저장' })).toBeEnabled();

  await page.getByRole('button', { name: '기록 저장' }).click();
  await expect(page.getByText('저장됨')).toBeVisible();
  await expect(page.getByLabel('저장할 제목')).toHaveValue('');
  await page.getByLabel('저장할 제목').fill('가'.repeat(81));
  await expect(page.getByRole('alert')).toContainText('제목은 80자까지 쓸 수 있습니다.');
  await expect(page.getByRole('button', { name: '기록 저장' })).toBeDisabled();
  await page.getByLabel('저장할 제목').fill('');
  await expect(page.getByLabel('저장할 제목')).toHaveValue('');
  await expect(page.getByRole('link', { name: '내 기록에서 보기' })).toBeVisible();
  await expect(page.getByRole('button', { name: '기록 저장' })).toBeDisabled();
  await page.screenshot({ path: `${SHOTS}/10-history-02-saved.png`, fullPage: true });

  await page.getByRole('button', { name: EMAIL }).click();
  await page.getByRole('link', { name: '내 기록', exact: true }).click();
  await expect(page).toHaveURL(/\/me$/);
  await expect(page.locator('.record-title')).toHaveText(DEFAULT_TITLE);
  await expect(page.locator('.record').first()).toContainText('걸린 곳 6개');
  await expect(page.getByText('기록 1개')).toBeVisible();
  await expect(page.getByTestId('record-stats')).toContainText('걸린 곳 합계 6개');
  await expect(page.getByTestId('record-genres')).toContainText('일반 1개');
  const listDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: '목록 내려받기' }).click();
  const listDownloaded = await listDownload;
  expect(listDownloaded.suggestedFilename()).toMatch(/^ai-ti-records-\d{4}-\d{2}-\d{2}\.md$/);
  const listReport = readFileSync((await listDownloaded.path())!, 'utf8');
  expect(listReport).toContain('# 내 검사 기록');
  expect(listReport).toContain(DEFAULT_TITLE);
  expect(listReport).toContain('| 일반 |');
  await expect(page.getByText('기록 목록을 내려받았습니다.')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/10-history-03-list.png`, fullPage: true });

  await page.reload();
  await expect(page.locator('.record-title')).toHaveText(DEFAULT_TITLE);
  await page.screenshot({ path: `${SHOTS}/10-history-04-list-reload.png`, fullPage: true });

  await page.getByLabel('기록 찾기').fill('없는말');
  await expect(page.getByText('맞는 기록이 없습니다')).toBeVisible();
  await expect(page.locator('.record')).toHaveCount(0);
  await expect(page.getByText('찾은 기록 0개')).toBeVisible();
  await expect(page.getByRole('button', { name: '목록 내려받기' })).toBeDisabled();
  await expect(page.getByTestId('record-empty')).toContainText('찾기 “없는말”');
  await page.screenshot({ path: `${SHOTS}/10-history-04b-search-empty.png`, fullPage: true });
  await page.getByRole('button', { name: '조건 지우기' }).click();
  await expect(page.getByLabel('기록 찾기')).toHaveValue('');
  await expect(page.locator('.record')).toHaveCount(1);
  await expect(page.getByText('찾은 기록 0개')).toHaveCount(0);
  await page.getByLabel('기록 찾기').fill(DEFAULT_TITLE.slice(0, 5));
  await expect(page.locator('.record')).toHaveCount(1);
  await expect(page.locator('.record-title')).toHaveText(DEFAULT_TITLE);
  await expect(page.locator('.record-title mark.search-hit')).toHaveText(DEFAULT_TITLE.slice(0, 5));
  await page.screenshot({ path: `${SHOTS}/10-history-04c-search-hit.png`, fullPage: true });
  await page.getByLabel('기록 찾기').fill('');
  await expect(page.locator('.record-title')).toHaveText(DEFAULT_TITLE);

  await page.locator('.record').click();
  await expect(page).toHaveURL(/\/me\/[^/]+$/);
  await expect(page.getByRole('heading', { name: DEFAULT_TITLE })).toBeVisible();
  await expect(page).toHaveTitle(`${DEFAULT_TITLE} · AI 티 검사기`);
  await expect(page.getByRole('heading', { name: '걸린 항목' })).toBeVisible();
  await expect(page.locator('.hits li').first()).toBeVisible();
  await page.getByText('원문에서 걸린 곳 보기').click();
  await expect(page.locator('.stored-highlight mark').first()).toBeVisible();
  const storedMarkLabel = ((await page.locator('.stored-highlight mark .sr-only').first().textContent()) ?? '').trim();
  expect(storedMarkLabel).toMatch(/^\(.+\)$/);
  expect(storedMarkLabel).not.toMatch(/\b[A-Z]{1,4}-\d{1,3}\b/);
  await page.getByRole('button', { name: '걸린 항목 복사' }).click();
  await expect(page.getByText('지금 규칙으로 걸린 항목을 복사했습니다.')).toBeVisible();
  const detailDigest = await page.evaluate(() => navigator.clipboard.readText());
  expect(detailDigest).toContain('AI 티 검사');
  expect(detailDigest).toContain('처방:');
  await page.getByRole('button', { name: '고쳐 쓰기 프롬프트 복사' }).click();
  await expect(page.getByText('프롬프트를 복사했습니다.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('편집자');
  await page.getByRole('button', { name: '원문 복사' }).click();
  await expect(page.getByText('원문을 복사했습니다.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(TEXT);
  await page.screenshot({ path: `${SHOTS}/10-history-05-detail.png`, fullPage: true });

  await page.getByRole('button', { name: '다시 검사' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId('score')).toBeVisible();
  await expect(page.getByLabel('검사할 글')).toHaveValue(TEXT);
  await expect(page.getByLabel('고쳐 쓰기 프롬프트')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/10-history-05b-recheck.png`, fullPage: true });

  await page.goto('/me');
  await page.locator('.record').click();
  await expect(page.getByRole('heading', { name: DEFAULT_TITLE })).toBeVisible();

  await page.getByLabel('제목').fill(EDITED_TITLE);
  await page.getByLabel('메모').fill('나중에 다시 볼 기록');
  await page.getByRole('button', { name: '제목·메모 저장' }).click();
  await expect(page.getByText('저장되었습니다.')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/10-history-06-edited.png`, fullPage: true });

  await page.getByRole('link', { name: '목록으로' }).click();
  await expect(page).toHaveURL(/\/me$/);
  await expect(page.locator('.record-title')).toHaveText(EDITED_TITLE);
  await expect(page.locator('.record-memo')).toHaveText('나중에 다시 볼 기록');
  await page.screenshot({ path: `${SHOTS}/10-history-07-list-updated.png`, fullPage: true });

  await page.locator('.record').click();
  const detailDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: '보고서 내려받기' }).click();
  const detailReport = readFileSync((await (await detailDownload).path())!, 'utf8');
  expect(detailReport).toContain('- 기록: 수정된 제목');
  expect(detailReport).toContain('- 메모: 나중에 다시 볼 기록');
  await expect(page.getByText('보고서를 내려받았습니다.')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/10-history-07b-detail-report.png`, fullPage: true });
  await page.getByRole('button', { name: '삭제' }).click();
  await expect(page.getByText('정말 삭제할까요?')).toBeVisible();
  await expect(page.getByRole('group', { name: '삭제 확인' }).getByRole('button', { name: '삭제' })).toBeFocused();
  await page.screenshot({ path: `${SHOTS}/10-history-08-delete-confirm.png`, fullPage: true });

  await page.keyboard.press('Escape');
  await expect(page.getByText('정말 삭제할까요?')).toHaveCount(0);
  await expect(page.getByRole('button', { name: '삭제' })).toBeFocused();

  await page.getByRole('button', { name: '삭제' }).click();
  await page.getByRole('group', { name: '삭제 확인' }).getByRole('button', { name: '삭제' }).click();
  await expect(page).toHaveURL(/\/me$/);
  await expect(page.locator('.record')).toHaveCount(0);
  await expect(page.getByText('아직 저장한 기록이 없습니다.')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/10-history-09-deleted.png`, fullPage: true });

  await page.goto('/');
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await page.getByLabel('저장할 제목').fill('직접 붙인 제목');
  await page.getByLabel('저장할 메모').fill('직접 쓴 메모');
  await page.getByRole('button', { name: '기록 저장' }).click();
  await expect(page.getByText('저장됨')).toBeVisible();
  await page.getByRole('button', { name: EMAIL }).click();
  await page.getByRole('link', { name: '내 기록', exact: true }).click();
  await expect(page.locator('.record-title')).toHaveText('직접 붙인 제목');
  await expect(page.locator('.record-memo')).toHaveText('직접 쓴 메모');
  await page.screenshot({ path: `${SHOTS}/10-history-09b-custom-title.png`, fullPage: true });

  await page.goto('/');
  await page.getByLabel('검사할 글').fill(`${TEXT} 결론적으로 좋다.`);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await page.getByLabel('저장할 제목').fill('하하하 기록');
  await page.getByRole('button', { name: '기록 저장' }).click();
  await expect(page.getByText('저장됨')).toBeVisible();
  await page.getByRole('button', { name: EMAIL }).click();
  await page.getByRole('link', { name: '내 기록', exact: true }).click();
  await expect(page.locator('.record-title').first()).toHaveText('하하하 기록');
  await page.getByLabel('정렬').selectOption('title');
  await expect(page.locator('.record-title').first()).toHaveText('직접 붙인 제목');
  await page.getByLabel('정렬').selectOption('newest');
  await expect(page.locator('.record-title').first()).toHaveText('하하하 기록');
  await page.screenshot({ path: `${SHOTS}/10-history-09c-sorted.png`, fullPage: true });
});

test('원문이 20,000자를 넘으면 저장 버튼이 잠기고 이유를 알린다', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('이메일').fill(EMAIL);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '로그인' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByLabel('검사할 글').fill('가'.repeat(20001));
  await expect(page.getByText('20,001자 / 20,000자')).toBeVisible();
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('원문이 20,000자를 넘어 저장할 수 없습니다.');
  await expect(page.getByRole('button', { name: '기록 저장' })).toBeDisabled();
  await page.screenshot({ path: `${SHOTS}/10-history-10-too-long.png`, fullPage: true });
});

test('없는 기록은 안내와 목록 링크를 보여 준다', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('이메일').fill(EMAIL);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '로그인' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto('/me/does-not-exist');
  await expect(page.getByText('기록을 찾을 수 없습니다. 이미 삭제되었을 수 있습니다.')).toBeVisible();
  await expect(page.getByRole('link', { name: '목록으로' }).first()).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/10-history-11-missing.png`, fullPage: true });
});

test('비교한 고친 글을 새 기록으로 저장한다', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('이메일').fill(EMAIL);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '로그인' }).click();
  await expect(page).toHaveURL(/\/$/);

  const revised = '이 문제에서 중요하다. 설계에서 핵심이다.';
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await page.getByLabel('고친 글').fill(revised);
  await page.getByRole('button', { name: '비교', exact: true }).click();
  await expect(page.getByTestId('compare-result')).toBeVisible();

  await page.getByLabel('고친 글 제목').fill('가'.repeat(81));
  await expect(page.getByText('제목은 80자까지 쓸 수 있습니다.')).toBeVisible();
  await expect(page.getByRole('button', { name: '고친 글 저장' })).toBeDisabled();
  await page.getByLabel('고친 글 제목').fill('  고친 글 제목 기록  ');
  await page.getByLabel('고친 글 메모').fill('비교 저장 메모');

  await page.getByRole('button', { name: '고친 글 저장' }).click();
  await expect(page.getByRole('link', { name: '고친 글 기록에서 보기' })).toBeVisible();
  await expect(page.getByRole('button', { name: '고친 글 저장' })).toBeDisabled();
  await expect(page.getByLabel('고친 글 제목')).toHaveValue('');
  await expect(page.getByLabel('고친 글 메모')).toHaveValue('');
  await page.screenshot({ path: `${SHOTS}/10-history-13-compare-saved.png`, fullPage: true });

  await page.getByRole('link', { name: '고친 글 기록에서 보기' }).click();
  await expect(page).toHaveURL(/\/me\/[^/]+$/);
  await expect(page.getByRole('heading', { name: '고친 글 제목 기록' })).toBeVisible();
  await expect(page.getByLabel('메모')).toHaveValue('비교 저장 메모');
  await expect(page.locator('.original')).toHaveText(revised);
});

test('목록에서 확인을 거쳐 바로 삭제한다', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('이메일').fill(EMAIL);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '로그인' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByLabel('검사할 글').fill(`${TEXT} 목록에서 지울 기록.`);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await page.getByLabel('저장할 제목').fill('목록 삭제 기록');
  await page.getByRole('button', { name: '기록 저장' }).click();
  await expect(page.getByText('저장됨')).toBeVisible();
  await page.getByRole('button', { name: EMAIL }).click();
  await page.getByRole('link', { name: '내 기록', exact: true }).click();
  await expect(page).toHaveURL(/\/me$/);

  await expect(page.getByRole('button', { name: '목록 삭제 기록 삭제' })).toBeVisible();
  const before = await page.locator('.record').count();
  await page.getByRole('button', { name: '목록 삭제 기록 삭제' }).click();
  await expect(page.getByRole('group', { name: '기록 삭제 확인' })).toBeVisible();
  await page.getByRole('group', { name: '기록 삭제 확인' }).getByRole('button', { name: '삭제', exact: true }).click();
  await expect(page.getByRole('button', { name: '목록 삭제 기록 삭제' })).toHaveCount(0);
  await expect(page.locator('.record')).toHaveCount(before - 1);
  await page.screenshot({ path: `${SHOTS}/10-history-12-list-delete.png`, fullPage: true });
});
