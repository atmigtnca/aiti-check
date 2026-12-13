import { mkdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const SHOTS = 'e2e-artifacts';
const TEXT = '이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다.';
const REVISED = '이 문제에서 중요하다. 설계에서 핵심이다. 운영에서 필요하다.';

test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
});

test('한 문단에서 같은 말이 되풀이되면 문서 경고로 짚는다', async ({ page }) => {
  await page.goto('/');
  await page
    .getByLabel('검사할 글')
    .fill('현대 사회에서 스트레스는 피할 수 없는 문제이다. 많은 사람들이 다양한 방법으로 스트레스를 해소하고 있다. 운동은 스트레스를 줄이는 데 매우 효과적이다.');
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.locator('.warnings')).toContainText('같은 말 되풀이');
  await expect(page.locator('.warnings')).toContainText('"스트레스"');
  await page.screenshot({ path: `${SHOTS}/11-check-00-repeat-warning.png`, fullPage: true });
});

test('검사, 원문 수정 시 결과 잠금, 다시 검사, 프롬프트 복사, 전후 비교', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(TEXT);
  await expect(page.locator('.char-count')).toHaveCount(0);
  await page.getByRole('button', { name: '검사', exact: true }).click();

  await expect(page.getByTestId('score')).toBeVisible();
  await expect(page.getByLabel('고쳐 쓰기 프롬프트')).toBeVisible();
  await expect(page.getByRole('status')).toContainText('걸린 곳');
  await expect(page.getByTestId('repeated-rules')).toHaveCount(0);
  await expect(page.locator('.hits')).toContainText('"~에 있어(서)"');
  await expect(page.getByTestId('priority-sentences')).toContainText('먼저 고칠 문장');
  await page.getByTestId('priority-sentences').locator('button').first().click();
  await expect(page.locator('mark.flash, .sentence.flash')).toHaveCount(1);
  await page.locator('.score-detail button.disclosure-trigger').click();
  await expect(page.locator('.score-detail')).toContainText('등급 경계');
  await expect(page.locator('.score-detail')).toContainText('무거운 지적을 가장 크게 세고');
  await expect(page.locator('.score-detail')).not.toContainText('가중치');
  const markLabel = ((await page.locator('mark .sr-only').first().textContent()) ?? '').trim();
  expect(markLabel).toMatch(/^\(.+\)$/);
  expect(markLabel).not.toMatch(/\b[A-Z]{1,4}-\d{1,3}\b/);
  await expect(page.getByLabel('형광펜 뜻')).toContainText('무거운 패턴 위반');
  await expect(page.getByLabel('형광펜 뜻')).toContainText('조건부 어휘·가벼운 패턴');
  await page.getByRole('button', { name: '걸린 항목 복사' }).click();
  await expect(page.getByText('걸린 항목을 복사했습니다.')).toBeVisible();
  const digest = await page.evaluate(() => navigator.clipboard.readText());
  expect(digest).toContain('AI 티 검사');
  expect(digest).toContain('처방:');
  await page.screenshot({ path: `${SHOTS}/11-check-01-checked.png`, fullPage: true });

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: '보고서 내려받기' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^ai-ti-report-\d{4}-\d{2}-\d{2}\.md$/);
  const reportPath = await download.path();
  expect(readFileSync(reportPath!, 'utf8')).toContain('# AI 티 검사 결과');
  expect(readFileSync(reportPath!, 'utf8')).toContain('## 반복된 규칙');
  await expect(page.getByText('보고서를 내려받았습니다.')).toBeVisible();

  await page.getByLabel('검사할 글').fill(`${TEXT} 결론적으로 좋다.`);
  await expect(page.getByText('검사한 뒤 글이 바뀌었습니다.')).toBeVisible();
  await expect(page.getByTestId('score')).toHaveCount(0);
  await expect(page.getByLabel('고쳐 쓰기 프롬프트')).toHaveCount(0);
  await page.screenshot({ path: `${SHOTS}/11-check-02-stale.png`, fullPage: true });

  await page.getByRole('button', { name: '다시 검사' }).click();
  await expect(page.getByTestId('score')).toBeVisible();
  await expect(page.getByLabel('고쳐 쓰기 프롬프트')).toBeVisible();

  await page.getByRole('button', { name: '프롬프트 복사', exact: true }).click();
  await expect(page.getByRole('button', { name: '복사됨' })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain('편집자');
  expect(copied).toContain('결론적으로');
  await page.screenshot({ path: `${SHOTS}/11-check-03-copied.png`, fullPage: true });

  await page.getByLabel('고친 글').fill(REVISED);
  await page.getByRole('button', { name: '비교', exact: true }).click();
  await expect(page.getByTestId('compare-result')).toBeVisible();
  await expect(page.getByTestId('compare-result').getByText('개선', { exact: true })).toBeVisible();
  await expect(page.getByTestId('compare-result')).toContainText('줄어든 항목');
  await expect(page.getByTestId('compare-result')).toContainText('"~에 있어(서)"');
  await expect(page.getByTestId('compare-result')).not.toContainText('A-3');
  const summary = page.getByTestId('compare-summary');
  await expect(summary).toContainText('전후 요약');
  await expect(summary.getByRole('row', { name: /등급/ })).toContainText('높음');
  await expect(summary.getByRole('row', { name: /등급/ })).toContainText('낮음');
  await expect(summary.getByRole('row', { name: /등급/ })).toContainText('바뀜');
  const hitRow = summary.getByRole('row', { name: /걸린 곳/ });
  await expect(hitRow).toContainText(/[0-9]+개/);
  await expect(hitRow).toContainText('0개');
  await expect(hitRow).toContainText(/-[0-9]+개/);
  await expect(page.getByTestId('compare-remaining')).toContainText('문장별 지적은 없지만 문서 경고 1건이 남았습니다.');
  await expect(page.getByTestId('compare-remaining')).toContainText('구체적 근거 없는 단언');
  await expect(page.getByRole('button', { name: '남은 곳 프롬프트 복사' })).toHaveCount(1);
  await page.getByRole('button', { name: '비교 결과 복사' }).click();
  await expect(page.getByText('비교 결과를 복사했습니다.')).toBeVisible();
  const compareText = await page.evaluate(() => navigator.clipboard.readText());
  expect(compareText).toContain('AI 티 전후 비교');
  expect(compareText).toContain('판정: 개선');
  expect(compareText).toContain('고친 글에 남은 AI 티: 문장별 없음 · 문서 경고 1건(구체적 근거 없는 단언)');
  await page.screenshot({ path: `${SHOTS}/11-check-04-compared.png`, fullPage: true });

  await page.getByLabel('고친 글').fill('이 문제에 있어 중요하다. 결론적으로 설계에서 핵심이다.');
  await page.getByRole('button', { name: '비교', exact: true }).click();
  await expect(page.getByTestId('compare-remaining')).toContainText('남은 걸린 곳 2개');
  await page.locator('.compare-highlight button.disclosure-trigger').click();
  await expect(page.locator('.compare-highlight mark')).toHaveCount(2);
  await page.getByRole('button', { name: '남은 곳 프롬프트 복사' }).click();
  await expect(page.getByText('남은 곳 프롬프트를 복사했습니다.')).toBeVisible();
  const secondPrompt = await page.evaluate(() => navigator.clipboard.readText());
  expect(secondPrompt).toContain('편집자');
  expect(secondPrompt).toContain('이 문제에 있어 중요하다');
  expect(secondPrompt).toContain('결론적으로');
  await page.screenshot({ path: `${SHOTS}/11-check-04b-remaining.png`, fullPage: true });

  await expect(page.getByTestId('compare-ignore').getByRole('button', { name: /모두 무시/ })).toHaveCount(2);
  await page.getByTestId('compare-ignore').getByRole('button', { name: /모두 무시/ }).first().click();
  await expect(page.getByTestId('compare-remaining')).toContainText('남은 걸린 곳 1개');
  await page.getByTestId('compare-ignore').getByRole('button', { name: /모두 무시/ }).first().click();
  await expect(page.getByTestId('compare-remaining')).toContainText('남은 AI 티를 모두 무시했습니다');
  await page.getByRole('button', { name: '비교 결과 복사' }).click();
  const ignoredText = await page.evaluate(() => navigator.clipboard.readText());
  expect(ignoredText).toContain('고친 글에 남은 AI 티: 없음');
  await page.getByRole('button', { name: '무시한 지적 2곳 되살리기' }).click();
  await expect(page.getByTestId('compare-remaining')).toContainText('남은 걸린 곳 2개');
  await page.screenshot({ path: `${SHOTS}/11-check-04c-compare-ignore.png`, fullPage: true });

  await page.getByLabel('고친 글').fill(`${REVISED} 그리고.`);
  await expect(page.getByTestId('compare-result')).toHaveCount(0);

  await page.getByLabel('검사할 글').fill(`${TEXT} 더.`);
  await expect(page.getByTestId('compare-result')).toHaveCount(0);
  await expect(page.getByText('검사한 뒤 글이 바뀌었습니다.')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/11-check-05-compare-cleared.png`, fullPage: true });
});

test('검사 규칙을 종류와 장르로 찾아본다', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await page.getByRole('link', { name: '검사 규칙' }).click();
  await expect(page).toHaveURL(/\/rules$/);
  await expect(page).toHaveTitle('검사 규칙 · AI 티 검사기');
  await expect(page.locator('.rule-list li')).toHaveCount(30);
  await expect(page.getByRole('button', { name: '남은 규칙 235개 더 보기' })).toBeVisible();
  await page.getByRole('button', { name: '처방 복사' }).first().click();
  await expect(page.getByText('규칙 처방을 복사했습니다.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('한 문단에 5회 이상');

  await page.getByLabel('규칙 찾기').fill('잠재력');
  await expect(page.locator('.rule-list li')).toHaveCount(1);
  await expect(page.locator('.rule-list li')).toContainText('어휘');
  await page.getByLabel('규칙 찾기').fill('');
  await page.getByLabel('종류').selectOption('패턴');
  await expect(page.locator('.rule-list li')).toHaveCount(30);
  await expect(page.getByRole('button', { name: '남은 규칙 38개 더 보기' })).toBeVisible();

  await page.getByLabel('종류').selectOption('전체');
  await page.getByLabel('장르').selectOption('논문');
  await page.getByLabel('규칙 찾기').fill('X-14');
  await expect(page.locator('.rule-list li')).toContainText('세 요소');
  await page.screenshot({ path: `${SHOTS}/11-check-06-rules.png`, fullPage: true });

  await page.getByLabel('규칙 찾기').fill('없는말');
  await expect(page.getByText('맞는 규칙이 없습니다. 다른 말로 찾아보세요.')).toBeVisible();
});

test('걸린 규칙 번호로 규칙 설명을 새 탭에서 연다', async ({ page, context }) => {
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  const ruleLink = page.locator('.hits .rule-ref').first();
  const ruleId = decodeURIComponent((await ruleLink.getAttribute('href'))?.split('rule=')[1] ?? '');
  expect(ruleId).not.toBe('');
  const [rulesPage] = await Promise.all([context.waitForEvent('page'), ruleLink.click()]);
  await rulesPage.waitForLoadState();
  await expect(rulesPage).toHaveURL(/\/rules\?rule=/);
  await expect(rulesPage.getByLabel('규칙 찾기')).toHaveValue(ruleId);
  await expect(rulesPage.locator('.rule-list li')).toHaveCount(1);
});

test('빈 입력창에서 예시 글을 넣고 검사한다', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '예시 글 넣기' }).click();
  await expect(page.getByLabel('검사할 글')).toHaveValue(/결론적으로/);
  await expect(page.getByRole('button', { name: '예시 글 넣기' })).toHaveCount(0);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.getByTestId('score')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/11-check-08-example.png`, fullPage: true });
});

test('첫 Tab으로 본문 건너뛰기 링크에 닿는다', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: '본문으로 건너뛰기' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});

test('Ctrl+Enter로 검사를 실행한다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByLabel('검사할 글').press('Control+Enter');
  await expect(page.getByTestId('score')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/11-check-07-shortcut.png`, fullPage: true });
});

test('클립보드가 거절하면 직접 복사하라고 알린다', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error('denied')) },
    });
  });
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await page.getByRole('button', { name: '프롬프트 복사', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('복사하지 못했습니다. 프롬프트를 직접 선택해 복사해 주세요.');
  await expect(page.getByRole('button', { name: '프롬프트 복사', exact: true })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/11-check-06-copy-failed.png`, fullPage: true });
});

test('새로고침해도 쓰던 글과 고친 글이 남고, 새로 시작으로 지운다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('검사할 글').fill('결론적으로 중요한 문제다.');
  await page.getByLabel('고친 글').fill('중요한 문제다.');
  await page.waitForTimeout(600);
  await page.reload();
  await expect(page.getByLabel('검사할 글')).toHaveValue('결론적으로 중요한 문제다.');
  await expect(page.getByLabel('고친 글')).toHaveValue('중요한 문제다.');
  await expect(page.getByText('이전에 쓰던 글을 이어서 불러왔습니다')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/11-check-09-restored.png`, fullPage: true });
  await page.getByRole('button', { name: '새로 시작' }).click();
  await expect(page.getByLabel('검사할 글')).toHaveValue('');
  await expect(page.getByText('이전에 쓰던 글을 이어서 불러왔습니다')).toHaveCount(0);
  await page.waitForTimeout(600);
  await page.reload();
  await expect(page.getByLabel('검사할 글')).toHaveValue('');
});

test('걸린 항목을 누르면 그 형광펜으로 이동해 잠깐 강조한다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  const hit = page.locator('.hits button.hit-jump').first();
  const target = await hit.getAttribute('aria-controls');
  expect(target).toMatch(/^mark-/);
  await expect(page.locator(`[id="${target}"]`)).toHaveCount(1);
  await hit.click();
  await expect(page.locator('mark.flash')).toHaveCount(1);
  await page.screenshot({ path: `${SHOTS}/11-check-10-hit-focus.png`, fullPage: true });
});

test('무시한 지적은 점수·등급·걸린 곳 수에서 빼고, 풀면 되돌린다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('검사할 글').fill('결론적으로 좋다.');
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.locator('.score-line')).toContainText('점수 37.5');
  await expect(page.locator('.score-line')).toContainText('등급 높음');
  await expect(page.locator('.score-line')).toContainText('걸린 곳 1개');

  await page.locator('.hits li').first().getByRole('button', { name: '무시' }).click();
  await expect(page.locator('.score-line')).toContainText('점수 0 / 100자');
  await expect(page.locator('.score-line')).toContainText('등급 낮음');
  await expect(page.locator('.score-line')).toContainText('무시 1곳 뺌');
  await page.locator('.score-detail button.disclosure-trigger').click();
  await expect(page.getByTestId('ignored-score')).toContainText('무시한 지적 1곳');
  const ignoredDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: '보고서 내려받기' }).click();
  const ignoredReport = readFileSync((await (await ignoredDownload).path())!, 'utf8');
  expect(ignoredReport).toContain('- 걸린 곳: 0개');
  expect(ignoredReport).not.toContain('결론적으로');
  await page.screenshot({ path: `${SHOTS}/11-check-12-ignored.png`, fullPage: true });

  await page.locator('.ignored-hits button.disclosure-trigger').click();
  await expect(page.locator('.ignored-hits')).toContainText('무시한 지적 1곳');
  await expect(page.locator('.ignored-hits')).toContainText('결론적으로');
  await expect(page.locator('.ignored-hits')).toContainText('결산·요약 상투구');
  await expect(page.locator('.ignored-hits')).not.toContainText('D-1');
  await page.screenshot({ path: `${SHOTS}/11-check-13-ignored-list.png`, fullPage: true });
  await page.locator('.ignored-hits').getByRole('button', { name: '모두 되살리기' }).click();
  await expect(page.locator('.score-line')).toContainText('점수 37.5');
  await expect(page.locator('.score-line')).toContainText('걸린 곳 1개');
  await expect(page.locator('.score-line')).not.toContainText('무시');
  await expect(page.locator('.ignored-hits')).toHaveCount(0);
});

test('되풀이되는 규칙의 지적을 걸러 모두 무시한다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await expect(page.getByTestId('repeated-rules')).toHaveCount(0);
  await expect(page.locator('.score-line')).toContainText('걸린 곳 6개');

  await page.getByLabel('규칙').selectOption({ index: 1 });
  const rows = page.locator('.hits > li');
  await expect(rows).toHaveCount(3);
  await expect(rows.first()).toContainText('"~에 있어(서)"');
  for (let i = 0; i < 3; i += 1) {
    await page.locator('.hits li').getByRole('button', { name: '무시', exact: true }).first().click();
  }
  await expect(page.locator('.score-line')).toContainText('무시 3곳 뺌');
  await expect(page.locator('.score-line')).toContainText('걸린 곳 3개');
  await expect(page.locator('.ignored-hits')).toContainText('무시한 지적 3곳');
  await page.screenshot({ path: `${SHOTS}/11-check-14-rule-ignored.png`, fullPage: true });
});

test('형광펜을 누르면 목록의 그 항목으로 이동해 강조한다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await page.locator('.highlight.pickable mark').first().click();
  const hit = page.locator('.hits li.flash');
  await expect(hit).toHaveCount(1);
  await expect(hit).toBeFocused();
  await expect(hit.locator('.rx')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/11-check-11-mark-to-hit.png`, fullPage: true });
});

test('모두 지우기는 확인을 거쳐 글·결과·고친 글을 비운다', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('검사할 글').fill(TEXT);
  await page.getByRole('button', { name: '검사', exact: true }).click();
  await page.getByLabel('고친 글').fill(REVISED);
  await expect(page.getByTestId('score')).toBeVisible();
  await page.getByRole('button', { name: '모두 지우기' }).click();
  await expect(page.getByRole('group', { name: '작업 비우기 확인' })).toBeVisible();
  await page.getByRole('group', { name: '작업 비우기 확인' }).getByRole('button', { name: '취소' }).click();
  await expect(page.getByLabel('검사할 글')).toHaveValue(TEXT);
  await page.getByRole('button', { name: '모두 지우기' }).click();
  await page.getByRole('group', { name: '작업 비우기 확인' }).getByRole('button', { name: '비우기' }).click();
  await expect(page.getByLabel('검사할 글')).toHaveValue('');
  await expect(page.getByLabel('고친 글')).toHaveValue('');
  await expect(page.getByTestId('score')).toHaveCount(0);
  await expect(page.getByRole('button', { name: '모두 지우기' })).toBeDisabled();
  await page.screenshot({ path: `${SHOTS}/11-check-11-cleared.png`, fullPage: true });
});
