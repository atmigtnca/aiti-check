import { mkdirSync } from 'node:fs';
import process from 'node:process';
import { expect, test } from '@playwright/test';
import { emulatorOrigin } from './support/emulator';

const EMAIL = `e2e-${Date.now()}@example.com`;
const PASSWORD = 'secret123';
const SHOTS = 'e2e-artifacts';
const AUTH_ORIGIN = emulatorOrigin(process.env);

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('가입, 새로고침 유지, 로그아웃, 보호 화면, 로그인 복귀', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: '로그인' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'AI 티 검사기' })).toHaveCount(1);
  await expect(page).toHaveTitle('로그인 · AI 티 검사기');
  await page.screenshot({ path: `${SHOTS}/01-login.png`, fullPage: true });

  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일').fill(EMAIL);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await expect(page.getByLabel('비밀번호')).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: '비밀번호 보기' }).click();
  await expect(page.getByLabel('비밀번호')).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: '비밀번호 숨기기' }).click();
  await expect(page.getByLabel('비밀번호')).toHaveAttribute('type', 'password');
  await page.screenshot({ path: `${SHOTS}/02-signup-form.png`, fullPage: true });
  await page.getByRole('button', { name: '가입하기' }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('button', { name: EMAIL })).toBeVisible();
  await expect(page).toHaveTitle('AI 티 검사기');
  await page.screenshot({ path: `${SHOTS}/03-signed-up.png`, fullPage: true });

  await page.reload();
  await expect(page.getByRole('button', { name: EMAIL })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/04-after-reload.png`, fullPage: true });

  await page.goto('/me');
  await expect(page.getByRole('heading', { name: '내 기록' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'AI 티 검사기' })).toHaveCount(1);
  await expect(page).toHaveTitle('내 기록 · AI 티 검사기');
  await page.reload();
  await expect(page).toHaveURL(/\/me$/);
  await expect(page.getByRole('heading', { name: '내 기록' })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/05-me-after-reload.png`, fullPage: true });

  await page.getByRole('button', { name: EMAIL }).click();
  await page.getByRole('button', { name: '로그아웃' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('link', { name: '로그인' })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/06-logged-out.png`, fullPage: true });

  await page.goto('/me');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: '로그인' })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/07-login-required.png`, fullPage: true });

  await page.getByLabel('이메일').fill(EMAIL);
  await page.getByLabel('비밀번호').fill('wrong-password');
  await page.getByRole('button', { name: '로그인' }).click();
  await expect(page.getByRole('alert')).toHaveText('이메일 또는 비밀번호가 올바르지 않습니다.');
  await page.screenshot({ path: `${SHOTS}/08-wrong-password.png`, fullPage: true });

  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '로그인' }).click();
  await expect(page).toHaveURL(/\/me$/);
  await expect(page.getByRole('heading', { name: '내 기록' })).toBeVisible();
  await expect(page.getByRole('button', { name: EMAIL })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/09-back-to-me.png`, fullPage: true });
});

test('비밀번호 재설정 메일을 요청하고 로그인으로 돌아온다', async ({ page }) => {
  const email = `reset-${Date.now()}@example.com`;
  await page.goto('/login');
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일').fill(email);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page.getByRole('button', { name: email })).toBeVisible();
  await page.getByRole('button', { name: email }).click();
  await page.getByRole('button', { name: '로그아웃' }).click();
  await page.goto('/login');

  await page.getByRole('button', { name: '비밀번호를 잊으셨나요?' }).click();
  await expect(page.getByRole('heading', { name: '비밀번호 재설정' })).toBeVisible();
  await expect(page).toHaveTitle('비밀번호 재설정 · AI 티 검사기');
  await page.getByLabel('이메일').fill(email);
  await page.getByRole('button', { name: '재설정 메일 받기' }).click();
  await expect(page.getByRole('status')).toContainText(`${email}로 재설정 메일을 보냈습니다`);
  await expect(page.getByRole('button', { name: '다시 보내기' })).toBeEnabled();
  await page.screenshot({ path: `${SHOTS}/10-reset-sent.png`, fullPage: true });

  const unknown = `nobody-${Date.now()}@example.com`;
  await page.getByLabel('이메일').fill(unknown);
  await expect(page.getByRole('button', { name: '재설정 메일 받기' })).toBeVisible();
  await page.getByRole('button', { name: '재설정 메일 받기' }).click();
  await expect(page.getByRole('status')).toContainText('로 재설정 메일을 보냈습니다');

  await page.getByRole('button', { name: '로그인으로 돌아가기' }).click();
  await expect(page.getByRole('heading', { name: '로그인' })).toBeVisible();
  await expect(page.getByLabel('이메일')).toHaveValue(unknown);
});

test('가입 직후 인증 안내를 보내고 인증을 확인한다', async ({ page, request }) => {
  const email = `verify-${Date.now()}@example.com`;
  await page.goto('/login');
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일').fill(email);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page.getByRole('heading', { name: '이메일 인증을 마쳐 주세요' })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/11-verify-notice.png`, fullPage: true });

  await page.getByRole('button', { name: '인증 확인' }).click();
  await expect(page.getByRole('alert')).toHaveText('아직 인증되지 않았습니다. 메일의 링크를 누른 뒤 다시 확인해 주세요.');

  await page.getByRole('button', { name: '인증 메일 받기' }).click();
  await expect(page.getByRole('status')).toHaveText('인증 메일을 보냈습니다. 받은 편지함이나 스팸함에서 링크를 눌러 주세요.');

  const codes = await request.get(`${AUTH_ORIGIN}/emulator/v1/projects/demo-aiti/oobCodes`);
  expect(codes.ok()).toBe(true);
  const body = (await codes.json()) as { oobCodes: { email: string; oobCode: string; requestType: string }[] };
  const code = body.oobCodes.find((entry) => entry.email === email && entry.requestType === 'VERIFY_EMAIL');
  expect(code).toBeTruthy();
  const applied = await request.post(
    `${AUTH_ORIGIN}/identitytoolkit.googleapis.com/v1/accounts:update?key=demo-api-key`,
    { data: { oobCode: code?.oobCode } },
  );
  expect(applied.ok()).toBe(true);

  await page.getByRole('button', { name: '인증 확인' }).click();
  await expect(page.getByRole('heading', { name: '이메일 인증을 마쳐 주세요' })).toHaveCount(0);
  await page.screenshot({ path: `${SHOTS}/12-verify-done.png`, fullPage: true });
});

test('계정을 지우면 기록과 로그인 자격이 함께 사라진다', async ({ page }) => {
  const email = `delete-${Date.now()}@example.com`;
  await page.goto('/login');
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일').fill(email);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByLabel('검사할 글').fill('이 문제에 있어 중요하다. 설계에 있어서 핵심이다.');
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await page.getByLabel('저장할 제목').fill('지울 기록');
  await page.getByRole('button', { name: '기록 저장' }).click();
  await expect(page.getByText('저장됨')).toBeVisible();

  await page.goto('/me');
  await expect(page.locator('.record-title')).toHaveText('지울 기록');
  await page.goto('/settings');
  await page.getByRole('button', { name: '계정 삭제' }).click();
  await expect(page.getByText('기록 1개와 내가 만든 규칙이 함께 지워지고', { exact: false })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/13-delete-account.png`, fullPage: true });
  await page.getByLabel('계정 비밀번호').fill('wrong-password');
  await page.getByRole('button', { name: '계정 영구 삭제' }).click();
  await expect(page.getByRole('alert')).toHaveText('이메일 또는 비밀번호가 올바르지 않습니다.');

  await page.getByLabel('계정 비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '계정 영구 삭제' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('status')).toHaveText('계정과 저장한 기록, 내 규칙을 모두 지웠습니다.');

  await page.reload();
  await expect(page.getByRole('heading', { name: '로그인' })).toBeVisible();
  await page.getByLabel('이메일').fill(email);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '로그인' }).click();
  await expect(page.getByRole('alert')).toHaveText('이메일 또는 비밀번호가 올바르지 않습니다.');
});

test('비밀번호를 바꾸고 새 비밀번호로 로그인한다', async ({ page }) => {
  const email = `change-${Date.now()}@example.com`;
  const next = 'newsecret456';
  await page.goto('/login');
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일').fill(email);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto('/settings');
  await page.getByLabel('지금 비밀번호').fill('wrong-password');
  await page.getByLabel('새 비밀번호', { exact: true }).fill(next);
  await page.getByLabel('새 비밀번호 확인').fill(next);
  await page.getByRole('button', { name: '비밀번호 변경' }).click();
  await expect(page.getByRole('alert')).toHaveText('이메일 또는 비밀번호가 올바르지 않습니다.');

  await page.getByLabel('지금 비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '비밀번호 변경' }).click();
  await expect(page.getByRole('status')).toHaveText('비밀번호를 바꿨습니다. 다음 로그인부터 새 비밀번호를 쓰세요.');
  await page.screenshot({ path: `${SHOTS}/17-password-changed.png`, fullPage: true });

  await page.getByRole('button', { name: email }).click();
  await page.getByRole('button', { name: '로그아웃' }).click();
  await expect(page.getByRole('heading', { name: '로그인' })).toBeVisible();
  await page.getByLabel('이메일').fill(email);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '로그인' }).click();
  await expect(page.getByRole('alert')).toHaveText('이메일 또는 비밀번호가 올바르지 않습니다.');

  await page.getByLabel('비밀번호').fill(next);
  await page.getByRole('button', { name: '로그인' }).click();
  await expect(page).toHaveURL(/\/settings$/);
  await expect(page.getByRole('button', { name: email })).toBeVisible();
});
