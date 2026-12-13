import { expect, test } from '@playwright/test';

const EMAIL = `profile-${Date.now()}@example.com`;
const PASSWORD = 'secret123';

test('프로필에서 표시 이름과 검사 기본값을 저장하면 다음 검사에 적용된다', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일').fill(EMAIL);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByRole('button', { name: EMAIL }).click();
  await page.getByRole('link', { name: '설정' }).click();
  await expect(page).toHaveURL(/\/settings$/);
  await expect(page.getByRole('heading', { name: '프로필' })).toBeVisible();
  await expect(page).toHaveTitle('프로필 · AI 티 검사기');
  await expect(page.locator('dd').filter({ hasText: EMAIL })).toHaveText(EMAIL);
  await expect(page.getByText('인증 전', { exact: false })).toBeVisible();
  await expect(page.getByText('아직 저장한 검사가 없습니다', { exact: false })).toBeVisible();

  await page.getByLabel('표시 이름').fill('다듬는 사람');
  await page.getByLabel('기본 장르').selectOption('보고서');
  await page.getByLabel('기본 대상 AI').selectOption('Claude');
  await page.getByRole('button', { name: '프로필 저장' }).click();
  await expect(page.getByText('프로필을 저장했습니다.', { exact: false })).toBeVisible();
  await page.screenshot({ path: 'e2e-artifacts/profile-saved.png', fullPage: true });

  await page.reload();
  await expect(page.getByLabel('표시 이름')).toHaveValue('다듬는 사람');
  await expect(page.getByLabel('기본 장르')).toHaveValue('보고서');
  await expect(page.getByLabel('기본 대상 AI')).toHaveValue('Claude');

  await page.goto('/');
  await expect(page.getByLabel('장르')).toHaveValue('보고서');
  await page.getByLabel('검사할 글').fill('본 연구는 매우 중요한 결과를 보여 준다.');
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.getByLabel('대상')).toHaveValue('Claude');
  await page.getByRole('button', { name: '기록 저장' }).click();
  await expect(page.getByText('저장됨', { exact: true })).toBeVisible();
  await page.goto('/settings');
  await expect(page.getByText('저장한 검사 1건', { exact: false })).toBeVisible();
  await page.screenshot({ path: 'e2e-artifacts/profile-usage.png', fullPage: true });
});
