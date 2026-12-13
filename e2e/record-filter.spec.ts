import { expect, test } from '@playwright/test';

const EMAIL = `record-filter-${Date.now()}@example.com`;
const PASSWORD = 'secret123';
const PAPER = '논문 초안 기록';
const GENERAL = '일반 초안 기록';
const AI_TEXT = '결론적으로 이 사업은 매우 중요하다. 또한, 잠재력을 잠금 해제할 수 있다.';

test('내 기록을 장르로 걸러 보고 요약도 거른 목록을 따른다', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: '처음이신가요? 가입하기' }).click();
  await page.getByLabel('이메일').fill(EMAIL);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByLabel('검사할 글').fill(AI_TEXT);
  await page.getByLabel('장르').selectOption('논문');
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await page.getByLabel('저장할 제목').fill(PAPER);
  await page.getByRole('button', { name: '기록 저장' }).click();
  await expect(page.getByText('저장됨')).toBeVisible();

  await page.getByLabel('검사할 글').fill(AI_TEXT);
  await page.getByLabel('장르').selectOption('일반');
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await page.getByLabel('저장할 제목').fill(GENERAL);
  await page.getByRole('button', { name: '기록 저장' }).click();
  await expect(page.getByText('저장됨')).toBeVisible();

  await page.goto('/me');
  await expect(page.locator('.records li')).toHaveCount(2);
  await expect(page.getByTestId('record-stats')).not.toContainText('고른 조건 기준');

  await page.getByLabel('장르').selectOption('논문');
  await expect(page.locator('.records li')).toHaveCount(1);
  await expect(page.locator('.records li')).toContainText(PAPER);
  await expect(page.getByText('찾은 기록 1개')).toBeVisible();
  const paperRow = await page.locator('.records li .muted').innerText();
  const paperHits = paperRow.match(/걸린 곳 (\d+)개/)![1];
  const paperScore = paperRow.match(/· (\d+(?:\.\d+)?)점/)![1];
  await expect(page.getByTestId('record-stats')).toContainText('고른 조건 기준');
  const paperGrade = paperRow.match(/· (낮음|보통|높음) ·/)![1];
  await expect(page.getByTestId('record-stats')).toContainText(`평균 ${paperScore}점`);
  await expect(page.getByTestId('record-stats')).toContainText(`걸린 곳 합계 ${paperHits}개`);
  await expect(page.getByTestId('record-grades')).toContainText(
    `등급 낮음 ${paperGrade === '낮음' ? 1 : 0}개 · 보통 ${paperGrade === '보통' ? 1 : 0}개 · 높음 ${paperGrade === '높음' ? 1 : 0}개`,
  );

  await page.getByLabel('장르').selectOption('메일');
  await expect(page.locator('.records li')).toHaveCount(0);
  await expect(page.getByText('지금 조건(장르 메일)과 맞는 기록이 없습니다.')).toBeVisible();
  await expect(page.getByTestId('record-stats')).toHaveCount(0);
  await expect(page.getByTestId('record-grades')).toHaveCount(0);

  await page.getByRole('button', { name: '조건 지우기' }).click();
  await expect(page.getByLabel('장르')).toHaveValue('전체');
  await expect(page.locator('.records li')).toHaveCount(2);
  await expect(page.getByTestId('record-stats')).not.toContainText('고른 조건 기준');
});
