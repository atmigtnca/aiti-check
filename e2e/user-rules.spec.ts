import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const EMAIL = `user-rules-${Date.now()}@example.com`;
const PASSWORD = 'secret123';
const SHOTS = 'e2e-artifacts';
const RULE_NAME = '접속 부사 쉼표';
const PATTERN = '또한,';
const PRESCRIPTION = '접속 부사를 지우고 문장을 나눕니다.';
const TEXT = '또한, 이 결과는 중요하다. 설계에 있어서 핵심이다.';
const EDITED_PRESCRIPTION = '겹친 접속 부사를 지우고 문장을 나눕니다.';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('사용자 규칙을 만들어 저장하고 검사에 적용한다', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일').fill(EMAIL);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByRole('link', { name: '검사 규칙' }).click();
  await expect(page.getByRole('heading', { name: '내 규칙' })).toBeVisible();
  await expect(page.getByText('아직 만든 규칙이 없습니다.')).toBeVisible();

  await page.getByLabel('규칙 이름').fill(RULE_NAME);
  await page.getByLabel('정규식').fill(PATTERN);
  await page.getByLabel('처방').fill(PRESCRIPTION);
  await page.getByLabel('정답 예문').fill('이 문장에는 규칙이 없다.');
  await page.getByLabel('오답 예문').fill('그러나 결과는 중요하다.');
  await page.getByRole('button', { name: '규칙 저장' }).click();
  await expect(page.getByRole('alert')).toContainText('정답 예문이 이 정규식과 맞지 않습니다.');
  await page.screenshot({ path: `${SHOTS}/13-user-rules-01-invalid.png`, fullPage: true });

  await page.getByLabel('정답 예문').fill('또한, 이 결과는 중요하다.');
  await page.getByRole('button', { name: '규칙 저장' }).click();
  await expect(page.getByText('규칙을 저장했습니다. 다음 검사부터 함께 적용됩니다.')).toBeVisible();
  await expect(page.getByText(RULE_NAME)).toBeVisible();
  await expect(page.getByLabel('규칙 이름')).toHaveValue('');
  await page.screenshot({ path: `${SHOTS}/13-user-rules-02-saved.png`, fullPage: true });

  await page.reload();
  await expect(page.getByText(RULE_NAME)).toBeVisible();
  await expect(page.getByText(PRESCRIPTION)).toBeVisible();

  await page.getByRole('button', { name: `${RULE_NAME} 수정` }).click();
  await expect(page.getByRole('heading', { name: '규칙 고치기' })).toBeVisible();
  await expect(page.getByLabel('정규식')).toHaveValue(PATTERN);
  await page.getByRole('button', { name: '고치기 취소' }).click();
  await expect(page.getByRole('heading', { name: '새 규칙' })).toBeVisible();
  await expect(page.getByLabel('처방')).toHaveValue('');

  await page.getByRole('button', { name: `${RULE_NAME} 수정` }).click();
  await page.getByLabel('처방').fill(EDITED_PRESCRIPTION);
  await page.getByRole('button', { name: '수정 저장' }).click();
  await expect(page.getByText('규칙을 고쳤습니다. 다음 검사부터 바뀐 규칙이 적용됩니다.')).toBeVisible();
  await expect(page.getByText(EDITED_PRESCRIPTION)).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/13-user-rules-06-edited.png`, fullPage: true });
  await page.reload();
  await expect(page.getByText(EDITED_PRESCRIPTION)).toBeVisible();

  await page.goto('/');
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.getByTestId('score')).toBeVisible();
  await expect(page.locator('.highlight mark').first()).toHaveAttribute('title', /접속 부사 쉼표/);
  await expect(page.locator('.hits li').first()).toContainText(EDITED_PRESCRIPTION);
  await page.screenshot({ path: `${SHOTS}/13-user-rules-03-checked.png`, fullPage: true });

  await page.getByRole('link', { name: '검사 규칙' }).click();
  await page.getByLabel('규칙 이름').fill('미리 보기 규칙');
  await page.getByLabel('정규식').fill(PATTERN);
  await expect(page.locator('.rule-preview [role="status"]')).toContainText('1곳');
  await expect(page.locator('.rule-preview code')).toContainText('또한,');
  await page.getByLabel('정답 예문').fill('또한, 이 결과는 중요하다.');
  await expect(page.locator('.rule-preview')).toContainText('정답 예문: 이 규칙에 걸립니다.');
  await page.getByLabel('오답 예문').fill('그러나 결과는 중요하다.');
  await expect(page.locator('.rule-preview')).toContainText('오답 예문: 걸리지 않습니다.');
  await page.screenshot({ path: `${SHOTS}/13-user-rules-05-preview.png`, fullPage: true });
  await page.getByLabel('규칙 이름').fill('');
  await page.getByLabel('정규식').fill('');
  await page.getByRole('button', { name: `${RULE_NAME} 삭제` }).click();
  await expect(page.getByRole('group', { name: '규칙 삭제 확인' })).toBeVisible();
  await page.getByRole('group', { name: '규칙 삭제 확인' }).getByRole('button', { name: '삭제', exact: true }).click();
  await expect(page.getByText(RULE_NAME)).toHaveCount(0);
  await expect(page.getByText('아직 만든 규칙이 없습니다.')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/13-user-rules-04-deleted.png`, fullPage: true });
});
