import { mkdirSync } from 'node:fs';
import process from 'node:process';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { emulatorOrigin } from './support/emulator';

const OWNER_EMAIL = `share-owner-${Date.now()}@example.com`;
const MEMBER_EMAIL = `share-member-${Date.now()}@example.com`;
const PASSWORD = 'secret123';
const SHOTS = 'e2e-artifacts';
const AUTH_ORIGIN = emulatorOrigin(process.env);
const RULE_NAME = '공유 접속 부사';
const TEXT = '또한, 이 결과는 중요하다. 설계에 있어서 핵심이다.';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

async function signUp(page: Page, email: string): Promise<void> {
  await page.goto('/login');
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByRole('textbox', { name: '이메일' }).fill(email);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/$/);
}

async function signIn(page: Page, email: string): Promise<void> {
  await page.goto('/login');
  await page.getByRole('textbox', { name: '이메일' }).fill(email);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '로그인' }).click();
  await expect(page).toHaveURL(/\/$/);
}

test('공유한 사용자 규칙을 멤버가 읽고 검사에 쓴다', async ({ page, request }) => {
  await signUp(page, MEMBER_EMAIL);
  await expect(page.getByRole('heading', { name: '이메일 인증을 마쳐 주세요' })).toBeVisible();
  await page.getByRole('button', { name: '인증 메일 받기' }).click();
  await expect(page.getByRole('status')).toHaveText('인증 메일을 보냈습니다. 받은 편지함이나 스팸함에서 링크를 눌러 주세요.');
  const codes = await request.get(`${AUTH_ORIGIN}/emulator/v1/projects/demo-aiti/oobCodes`);
  expect(codes.ok()).toBe(true);
  const body = (await codes.json()) as { oobCodes: { email: string; oobCode: string; requestType: string }[] };
  const code = body.oobCodes.filter((entry) => entry.email === MEMBER_EMAIL && entry.requestType === 'VERIFY_EMAIL').at(-1);
  expect(code).toBeTruthy();
  const applied = await request.post(
    `${AUTH_ORIGIN}/identitytoolkit.googleapis.com/v1/accounts:update?key=demo-api-key`,
    { data: { oobCode: code?.oobCode } },
  );
  expect(applied.ok()).toBe(true);
  await page.getByRole('button', { name: '인증 확인' }).click();
  await expect(page.getByRole('heading', { name: '이메일 인증을 마쳐 주세요' })).toHaveCount(0);
  await page.getByRole('button', { name: MEMBER_EMAIL }).click();
  await page.getByRole('button', { name: '로그아웃' }).click();
  await expect(page.getByRole('link', { name: '로그인' })).toBeVisible();

  await signUp(page, OWNER_EMAIL);
  await page.getByRole('link', { name: '검사 규칙' }).click();
  await expect(page.getByText('아직 만든 규칙이 없습니다.')).toBeVisible();
  await page.getByLabel('규칙 이름').fill(RULE_NAME);
  await page.getByLabel('정규식').fill('또한,');
  await page.getByLabel('처방').fill('접속 부사를 지우고 문장을 나눕니다.');
  await page.getByLabel('정답 예문').fill('또한, 이 결과는 중요하다.');
  await page.getByLabel('오답 예문').fill('그러나 결과는 중요하다.');
  await page.getByRole('button', { name: '규칙 저장' }).click();
  await expect(page.getByText('규칙을 저장했습니다. 다음 검사부터 함께 적용됩니다.')).toBeVisible();

  await page.getByRole('checkbox', { name: '공유' }).check();
  await page.getByLabel('공유할 이메일').fill(MEMBER_EMAIL);
  await page.getByRole('button', { name: '공유 설정 저장' }).click();
  await expect(page.getByText('공유 설정을 저장했습니다.')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/14-sharing-01-owner.png`, fullPage: true });

  await page.getByRole('button', { name: OWNER_EMAIL }).click();
  await page.getByRole('button', { name: '로그아웃' }).click();
  await expect(page.getByRole('link', { name: '로그인' })).toBeVisible();
  await signIn(page, MEMBER_EMAIL);
  await page.getByRole('link', { name: '검사 규칙' }).click();
  await expect(page.getByText(RULE_NAME)).toBeVisible();
  await expect(page.getByText('공유받음')).toBeVisible();
  await expect(page.getByRole('button', { name: `${RULE_NAME} 삭제` })).toHaveCount(0);
  await page.screenshot({ path: `${SHOTS}/14-sharing-02-member.png`, fullPage: true });

  await page.goto('/');
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.getByTestId('score')).toBeVisible();
  await expect(page.locator('.highlight mark').first()).toHaveAttribute('title', new RegExp(RULE_NAME));
  await page.screenshot({ path: `${SHOTS}/14-sharing-03-member-check.png`, fullPage: true });
});
