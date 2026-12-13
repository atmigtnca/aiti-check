import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const PASSWORD = 'secret123';
const SHOTS = 'e2e-artifacts';
const PATTERN = '또한,';
const PRESCRIPTION = '접속 부사를 지우고 문장을 나눕니다.';
const SAVED = '규칙을 저장했습니다. 다음 검사부터 함께 적용됩니다.';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

async function signUp(page: Page, email: string): Promise<void> {
  await page.goto('/login');
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일', { exact: true }).fill(email);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/$/);
}

async function addRule(page: Page, name: string): Promise<void> {
  await page.getByLabel('규칙 이름').fill(name);
  await page.getByLabel('정규식').fill(PATTERN);
  await page.getByLabel('처방').fill(PRESCRIPTION);
  await page.getByLabel('정답 예문').fill('또한, 이 결과는 중요하다.');
  await page.getByLabel('오답 예문').fill('그러나 결과는 중요하다.');
  await page.getByRole('button', { name: '규칙 저장' }).click();
  await expect(page.getByText(SAVED)).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: name })).toBeVisible();
}

test('찾기로 걸러 둔 채 규칙을 저장해도 방금 저장한 규칙이 목록에 보인다', async ({ page }) => {
  await signUp(page, `rule-save-visible-${Date.now()}@example.com`);
  await page.getByRole('link', { name: '검사 규칙' }).click();
  await expect(page.getByRole('heading', { name: '내 규칙' })).toBeVisible();

  for (const name of ['군더더기 하나', '군더더기 둘', '군더더기 셋', '군더더기 넷', '영문 약어']) {
    await addRule(page, name);
  }

  const finder = page.getByLabel('내 규칙 찾기');
  await expect(finder).toBeVisible();
  await finder.fill('군더더기');
  await expect(page.getByText('규칙 5개 중 4개')).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: '영문 약어' })).toHaveCount(0);

  await addRule(page, '방금 쓴 규칙');

  await expect(finder).toHaveValue('');
  await expect(page.getByText('규칙 5개 중 4개')).toHaveCount(0);
  const savedRow = page.getByRole('listitem').filter({ hasText: '방금 쓴 규칙' });
  await expect(savedRow).toBeVisible();
  await expect(savedRow).toContainText('방금 저장');
  await expect(page.getByRole('listitem').filter({ hasText: '영문 약어' })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/rules-save-visible-1280.png`, fullPage: true });
});
