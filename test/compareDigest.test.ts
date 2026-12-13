import { describe, expect, it } from 'vitest';
import { compare } from '../src/compare/engineCompare';
import { compareDigest } from '../src/compare/compareDigest';
import { ignoringRule } from '../src/engine/ignored';
import { spanKey } from '../src/prompt/promptBuilder';

const BEFORE = '이 문제에 있어 중요하다. 결론적으로 설계에 있어서 핵심이다. 운영에 있어 필요하다.';
const CLEAN = '이 문제에서 중요하다. 설계에서 핵심이다. 운영에서 필요하다.';

describe('전후 비교 복사문', () => {
  it('점수 변화·변경률·판정·줄어든 항목·남은 티를 한 글에 담는다', () => {
    const comparison = compare(BEFORE, CLEAN, '일반');
    const digest = compareDigest(comparison);
    const lines = digest.split('\n');
    expect(lines[0]).toBe(`AI 티 전후 비교: ${comparison.before.score.per100}점 → ${comparison.after.score.per100}점 (${comparison.scoreDelta > 0 ? '+' : ''}${comparison.scoreDelta})`);
    expect(lines[1]).toContain('변경률');
    expect(lines[1]).toContain(comparison.changeLevel);
    expect(lines[2]).toBe('판정: 개선');
    expect(lines[3]).toBe(
      `등급 ${comparison.before.score.grade} → ${comparison.after.score.grade} · 걸린 곳 ${comparison.before.spans.length} → ${comparison.after.spans.length}개`,
    );
    expect(digest).toContain('줄어든 항목:');
    expect(digest).toContain('A-3');
    expect(digest).toContain(`고친 글에 남은 AI 티: 문장별 없음 · 문서 경고 ${comparison.after.warnings.length}건(`);
    for (const warning of comparison.after.warnings) expect(digest).toContain(warning.name);
  });

  it('남은 규칙이 있으면 건수와 횟수를 적고, 의미 변경·새 티도 함께 적는다', () => {
    const comparison = compare('2024년에 이 문제에 있어 중요하다. 결론적으로 좋다.', '이 문제에 있어 중요하다.', '일반');
    const digest = compareDigest(comparison);
    expect(digest).toContain('고친 글에 남은 AI 티:');
    expect(digest).toContain('회');
    expect(digest).toContain('의미 변경 의심: 숫자 "2024" (문장 1)');
  });

  it('무시한 남은 지적을 건수·점수·남은 티에서 함께 뺀다', () => {
    const comparison = compare('이 문제에 있어 중요하다. 결론적으로 설계에서 핵심이다. 운영에 있어 필요하다.', '이 문제에 있어 중요하다. 결론적으로 설계에서 핵심이다.');
    expect(comparison.after.spans.length).toBe(2);
    const ruleId = comparison.after.spans[0].ruleId;
    const ignored = ignoringRule(new Set(), comparison.after.spans, ruleId);
    const visible = comparison.after.spans.filter((span) => !ignored.has(spanKey(span)));
    const digest = compareDigest(comparison, ignored);
    expect(visible.length).toBe(1);
    expect(digest).toContain(`걸린 곳 ${comparison.before.spans.length} → 1개`);
    expect(digest).toContain('고친 글에 남은 AI 티: 1곳');
    expect(digest.split('고친 글에 남은 AI 티: ')[1]).not.toContain(ruleId);
  });

  it('남은 지적을 모두 무시하면 남은 AI 티를 없음으로 적는다', () => {
    const comparison = compare('이 문제에 있어 중요하다. 결론적으로 설계에서 핵심이다.', '이 문제에 있어 중요하다. 결론적으로 설계에서 핵심이다.');
    const ignored = ignoringRule(new Set(), comparison.after.spans, comparison.after.spans[0].ruleId);
    const all = ignoringRule(ignored, comparison.after.spans, comparison.after.spans[1].ruleId);
    const digest = compareDigest(comparison, all);
    expect(digest).toContain(`걸린 곳 ${comparison.before.spans.length} → 0개`);
    expect(digest).toContain('고친 글에 남은 AI 티: 없음');
  });

  it('문서 경고만 남으면 남은 티를 없음으로 적지 않고 경고 이름을 적는다', () => {
    const warningOnly = '우리는 매일 노력합니다. 우리는 함께 성장합니다. 우리는 꾸준히 기여합니다. 우리는 크게 발전합니다.';
    const comparison = compare(CLEAN, warningOnly, '일반');
    expect(comparison.after.spans).toEqual([]);
    expect(comparison.after.warnings.length).toBeGreaterThan(0);
    const digest = compareDigest(comparison);
    expect(digest).toContain(`고친 글에 남은 AI 티: 문장별 없음 · 문서 경고 ${comparison.after.warnings.length}건(`);
    expect(digest).not.toContain('고친 글에 남은 AI 티: 없음');
    for (const warning of comparison.after.warnings) expect(digest).toContain(warning.name);
  });

  it('줄어든 항목이 없으면 없음으로 적는다', () => {
    const comparison = compare(CLEAN, CLEAN, '일반');
    const digest = compareDigest(comparison);
    expect(digest).toContain('줄어든 항목: 없음');
    expect(digest).toContain('새로 생긴 항목: 없음');
  });

  it('무시한 지적을 줄어든·새로 생긴 항목에서 빼고 무시 수를 적는다', () => {
    const comparison = compare(CLEAN, BEFORE, '일반');
    expect(comparison.added.length).toBeGreaterThan(0);
    const addedRule = comparison.added[0].ruleId;
    const ignored = ignoringRule(new Set(), comparison.after.spans, addedRule);
    const digest = compareDigest(comparison, ignored);
    const lines = digest.split('\n');
    expect(ignored.size).toBeGreaterThan(0);
    expect(digest).toContain(`무시한 지적 ${ignored.size}곳 뺌`);
    expect(lines.find((text) => text.startsWith('새로 생긴 항목:'))).not.toContain(addedRule);
    expect(lines.find((text) => text.startsWith('줄어든 항목:'))).not.toContain(addedRule);
    expect(lines.find((text) => text.startsWith('새로 생긴 AI 티:')) ?? '').not.toContain(addedRule);
  });

  it('무시한 지적이 없으면 무시 수를 적지 않고 항목은 원래 비교를 그대로 쓴다', () => {
    const comparison = compare(CLEAN, BEFORE, '일반');
    const digest = compareDigest(comparison);
    expect(digest).not.toContain('무시한 지적');
    for (const delta of [...comparison.reduced, ...comparison.added]) {
      expect(digest).toContain(`${delta.ruleId} ${delta.before}→${delta.after}`);
    }
  });

  it('무시로 보이는 점수가 개선으로 바뀌면 판정도 개선으로 적는다', () => {
    const comparison = compare(
      '이 문제에 있어 중요하다. 결론적으로 설계에서 핵심이다.',
      '이 문제에 있어 중요하다. 결론적으로 설계에서 핵심이다. 운영에 있어 필요하다. 게다가 운영에 있어 필요하다.',
      '일반',
    );
    expect(comparison.improved).toBe(false);
    expect(comparison.meaningChanges).toEqual([]);
    const ignored = new Set(comparison.after.spans.map(spanKey));
    const lines = compareDigest(comparison, ignored).split('\n');
    expect(lines[0]).toBe(
      `AI 티 전후 비교: ${comparison.before.score.per100}점 → 0점 (-${comparison.before.score.per100})`,
    );
    expect(lines[2]).toBe('판정: 개선');
  });

  it('의미 변경이 있으면 모두 무시해도 판정을 개선으로 적지 않는다', () => {
    const comparison = compare('2024년에 이 문제에 있어 중요하다. 결론적으로 좋다.', '이 문제에 있어 중요하다.', '일반');
    expect(comparison.meaningChanges.length).toBeGreaterThan(0);
    const lines = compareDigest(comparison, new Set(comparison.after.spans.map(spanKey))).split('\n');
    expect(lines[2]).toBe('판정: 개선으로 보지 않음');
  });

  it('점수는 그대로인데 문서 경고만 줄면 개선으로 적는다', () => {
    const pairs: [string, string][] = [
      [
        '이 태도는 중요하다. 이 습관은 결과를 바꾼다. 이 방식은 삶을 만들다.',
        '2023년 조사에서 응답자 61%가 이 방식을 쓴다고 답했다. 같은 기간 비용은 12% 줄었다. 다음 달에도 이 조사를 이어간다.',
      ],
      [
        '노력은 중요하다. 습관은 결과를 바꾼다. 태도는 삶을 만들다.',
        '지난해 방문객은 1,204명이었다. 안내 창구는 오전 9시부터 오후 5시까지 열었다. 새 표지판은 214곳에 붙였다.',
      ],
      [
        '이 선택은 중요하다. 이 경험은 결과를 바꾼다. 이 태도는 삶을 만들다.',
        '실험군은 8주간 매일 30분씩 프로그램에 참여했다. 대조군보다 점수가 12점 높았다. 수업은 화요일과 목요일에 열렸다.',
      ],
    ];
    for (const [before, after] of pairs) {
      const comparison = compare(before, after, '일반');
      expect(comparison.scoreDelta, before).toBe(0);
      expect(comparison.after.warnings.length, before).toBeLessThan(comparison.before.warnings.length);
      expect(comparison.meaningChanges, before).toEqual([]);
      expect(compareDigest(comparison).split('\n')[2], before).toBe('판정: 개선');
    }
  });

  it('문서 경고가 그대로거나 늘면 개선으로 적지 않는다', () => {
    const abstract = '이 태도는 중요하다. 이 습관은 결과를 바꾼다. 이 방식은 삶을 만들다.';
    const concrete = '2023년 조사에서 응답자 61%가 이 방식을 쓴다고 답했다. 같은 기간 비용은 12% 줄었다. 다음 달에도 이 조사를 이어간다.';
    expect(compareDigest(compare(abstract, abstract, '일반')).split('\n')[2]).toBe('판정: 개선으로 보지 않음');
    expect(compareDigest(compare(concrete, abstract, '일반')).split('\n')[2]).toBe('판정: 개선으로 보지 않음');
  });

  it('점수가 줄면 문서 경고가 그대로여도 개선으로 적는다', () => {
    const comparison = compare(BEFORE, '이 태도는 중요하다. 이 습관은 결과를 바꾼다. 이 방식은 삶을 만들다.', '일반');
    expect(comparison.scoreDelta).toBeLessThan(0);
    expect(compareDigest(comparison).split('\n')[2]).toBe('판정: 개선');
  });

  it('문서 경고 변화를 한 줄로 적고, 변화가 없으면 줄을 넣지 않는다', () => {
    const comparison = compare('그는 갑니다. 그는 봅니다. 그는 잡니다. 그는 먹습니다.', '그는 갔다. 그녀는 보았다. 아이는 잤다. 우리는 먹었다.');
    const digest = compareDigest(comparison);
    expect(digest).toContain('문서 신호: 같은 종결어미 연속 4→없음');
    const unchanged = compare('결론적으로 좋다.', '좋다.');
    expect(unchanged.warningDeltas).toEqual([]);
    expect(compareDigest(unchanged)).not.toContain('문서 신호:');
  });

  it('비율 경고는 백분율로 적고 사라진 경고는 없음으로 적는다', () => {
    const digest = compareDigest(
      compare(
        '그리고 경제가 좋아졌다. 또한 시장은 커졌다. 그러나 위험도 남았다. 그래서 준비가 필요하다.',
        '경제가 좋아졌다. 시장은 커졌다. 위험도 남았다. 준비가 필요하다.',
      ),
    );
    expect(digest).toContain('접속사로 시작하는 문장 75%→없음');
    expect(digest).not.toContain('0.75→0');
  });

  it('비율 경고가 양쪽 모두 있으면 두 값을 백분율로 적는다', () => {
    const digest = compareDigest(
      compare(
        '가방은 가볍고, 튼튼합니다. 신발은 싸고, 편합니다. 모자는 크고, 예쁩니다. 장갑은 따뜻하고, 부드럽습니다.',
        '가방은 가볍고 튼튼합니다. 신발은 싸고, 편합니다. 모자는 크고, 예쁩니다. 장갑은 따뜻하고, 부드럽습니다.',
      ),
    );
    expect(digest).toContain('쉼표 포함 문장 비율 100%→75%');
  });

  it('새로 생긴 경고는 없음에서 값으로 적는다', () => {
    const digest = compareDigest(
      compare('그는 갔다. 그녀는 보았다. 아이는 잤다. 우리는 먹었다.', '그는 갑니다. 그는 봅니다. 그는 잡니다. 그는 먹습니다.'),
    );
    expect(digest).toContain('같은 종결어미 연속 없음→4');
  });

  it('문장 길이 균일성은 값이 아니라 경고가 사라진 것으로 적는다', () => {
    const digest = compareDigest(
      compare(
        '그는 집에 갔다. 그녀는 학교에 갔다. 아이는 밥을 먹었다. 어머니는 문을 열었다. 아버지는 신문을 읽었다. 동생은 방에서 잤다.',
        '그는 집에 갔다. 그녀는 학교에 갔다. 아이는 맛있는 밥을 먹었다. 어머니는 크게 문을 열었다. 아버지는 두꺼운 신문을 읽었다. 동생은 따뜻한 방에서 잤다.',
      ),
    );
    expect(digest).toContain('문장 길이 균일성 0.11→없음');
  });

  it('바뀐 문장과 새 문장 수를 복사문에 적는다', () => {
    const digest = compareDigest(compare('가입니다. 나입니다. 다입니다.', '가입니다. 라입니다. 다입니다. 마입니다.'));
    expect(digest).toContain('문장별 변경: 바뀐 문장 1개 · 새 문장 1개 · 그대로 2개');
  });

  it('빠진 문장 수를 복사문에 적는다', () => {
    const digest = compareDigest(compare('가입니다. 나입니다. 다입니다.', '가입니다. 다입니다.'));
    expect(digest).toContain('문장별 변경: 바뀐 문장 0개 · 빠진 문장 1개 · 그대로 2개');
  });

  it('두 문장을 하나로 합치면 합침 쌍 수를 복사문에 적는다', () => {
    const digest = compareDigest(
      compare(
        '그는 매일 아침 공원을 산책했다. 비가 오는 날에는 우산을 썼다.',
        '그는 매일 아침 공원을 산책했고, 비가 오는 날에는 우산을 썼다.',
      ),
    );
    expect(digest).toContain('문장별 변경: 바뀐 문장 1개 · 그대로 0개 · 합침 1쌍');
  });

  it('한 문장을 둘로 나누면 나눔 쌍 수를 복사문에 적는다', () => {
    const digest = compareDigest(
      compare('그는 공원을 산책했고 비가 오는 날에는 우산을 썼다.', '그는 공원을 산책했다. 비가 오는 날에는 우산을 썼다.'),
    );
    expect(digest).toContain('문장별 변경: 바뀐 문장 1개 · 그대로 0개 · 나눔 1쌍');
  });

  it('바뀐 문장이 없으면 그대로 문장 수만 적는다', () => {
    const digest = compareDigest(compare('가입니다. 나입니다. 다입니다.', '가입니다. 나입니다. 다입니다.'));
    expect(digest).toContain('문장별 변경: 바뀐 문장 0개 · 그대로 3개');
  });

  it('문장별 변경 줄은 등급 줄 다음에 온다', () => {
    const comparison = compare(BEFORE, CLEAN, '일반');
    const lines = compareDigest(comparison).split('\n');
    expect(lines[3]).toContain('등급');
    expect(lines[4]).toBe('문장별 변경: 바뀐 문장 3개 · 그대로 0개');
  });

  it('숫자가 바뀌면 원래 값과 바뀐 값을 함께 적는다', () => {
    const digest = compareDigest(compare('2024년 예산은 3억 원이었다. 바람이 분다.', '2025년 예산은 3억 원이었다. 바람이 분다.'));
    expect(digest).toContain('숫자 "2024" → "2025"');
  });

  it('인용이 바뀌면 원래 인용과 바뀐 인용을 함께 적는다', () => {
    const digest = compareDigest(compare('그는 "성장했다"고 말했다. 바람이 분다.', '그는 "후퇴했다"고 말했다. 바람이 분다.'));
    expect(digest).toContain('인용 "성장했다" → "후퇴했다"');
  });

  it('방향이 바뀌면 원래 방향과 바뀐 방향을 함께 적는다', () => {
    const digest = compareDigest(compare('바람은 북쪽에서 분다. 하늘이 맑다.', '바람은 남쪽에서 분다. 하늘이 맑다.'));
    expect(digest).toContain('방향 "북쪽" → "남쪽에서"');
  });

  it('계절과 시간이 바뀌면 바뀐 낱말을 함께 적는다', () => {
    expect(compareDigest(compare('봄에 꽃이 핀다. 바람이 분다.', '가을에 꽃이 핀다. 바람이 분다.'))).toContain('계절 "봄" → "가을에"');
    expect(compareDigest(compare('아침에 일어나 운동한다. 바람이 분다.', '저녁에 일어나 운동한다. 바람이 분다.'))).toContain('시간 "아침" → "저녁에"');
  });

  it('한글 숫자가 바뀌면 바뀐 한글 숫자를 함께 적는다', () => {
    const digest = compareDigest(compare('예산은 삼백만 원이었다. 바람이 분다.', '예산은 사백만 원이었다. 바람이 분다.'));
    expect(digest).toContain('숫자 "삼백만" → "사백만"');
  });

  it('숫자 표기가 바뀌고 값도 다르면 바뀐 값을 함께 적는다', () => {
    expect(compareDigest(compare('모인 사람은 300명이었다. 바람이 분다.', '모인 사람은 사백 명이었다. 바람이 분다.'))).toContain('숫자 "300" → "사백"');
    expect(compareDigest(compare('모인 사람은 삼백 명이었다. 바람이 분다.', '모인 사람은 400명이었다. 바람이 분다.'))).toContain('숫자 "삼백" → "400"');
  });

  it('천 단위 콤마는 원래 값과 바뀐 값을 모두 콤마 없이 적는다', () => {
    const digest = compareDigest(compare('예산은 1,234원이었다. 바람이 분다.', '예산은 1,235원이었다. 바람이 분다.'));
    expect(digest).toContain('숫자 "1234" → "1235"');
    expect(digest).not.toContain('1,234');
  });

  it('숫자가 있던 문장이 없어지면 문장 없어짐을 함께 적는다', () => {
    const digest = compareDigest(compare('예산은 2024년에 확정됐다. 바람이 분다. 하늘이 맑다.', '바람이 분다. 하늘이 맑다.'));
    expect(digest).toContain('숫자 "2024"');
    expect(digest).toContain('문장 없어짐');
  });

  it('걸린 곳과 문서 경고가 함께 남으면 경고 이름을 복사문에 적는다', () => {
    const after = '이 문제에 있어 중요하다. 우리는 매일 노력합니다. 우리는 함께 성장합니다. 우리는 꾸준히 기여합니다. 우리는 크게 발전합니다.';
    const comparison = compare(after, after, '일반');
    expect(comparison.after.spans.length).toBeGreaterThan(0);
    expect(comparison.after.warnings.length).toBeGreaterThan(0);
    const digest = compareDigest(comparison);
    for (const warning of comparison.after.warnings) expect(digest).toContain(warning.name);
  });

  it('코드 블록 줄은 문장으로 세지 않고 본문 문장만 센다', () => {
    const before = '# 제목입니다\n\n첫 문장입니다. 둘째 문장입니다.\n\n```\n코드 문장입니다\n```\n\n- 목록 문장입니다.';
    const after = '# 제목입니다\n\n첫 문장입니다. 달라진 둘째 문장입니다.\n\n```\n코드 문장입니다\n```\n\n- 목록 문장입니다.';
    expect(compareDigest(compare(before, after))).toContain('문장별 변경: 바뀐 문장 1개 · 그대로 3개');
  });

  it('코드 블록 안만 바뀌면 바뀐 문장으로 세지 않는다', () => {
    const before = '첫 문장입니다. 둘째 문장입니다.\n\n```\n코드 문장입니다\n```';
    const after = '첫 문장입니다. 둘째 문장입니다.\n\n```\n달라진 코드 문장입니다\n```';
    expect(compareDigest(compare(before, after))).toContain('문장별 변경: 바뀐 문장 0개 · 그대로 2개');
  });
});
