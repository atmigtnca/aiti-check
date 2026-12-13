import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { spanKey } from '../src/prompt/promptBuilder';
import { hasDigestItems, hitDigest } from '../src/prompt/hitDigest';

describe('걸린 항목 복사문', () => {
  it('점수·등급·건수를 머리에 두고 규칙마다 표현과 처방을 적는다', () => {
    const result = analyze('이 문제에 있어 중요하다. 결론적으로 좋다.', '일반');
    const digest = hitDigest(result);
    expect(digest.split('\n')[0]).toBe(`AI 티 검사: ${result.score.per100}점/100자 · 등급 ${result.score.grade} · 걸린 곳 ${result.spans.length}개`);
    expect(digest).toContain('문장 ');
    expect(digest).toContain('처방: ');
    expect(digest).toContain('"결론적으로"');
  });

  it('한 문장에 걸린 표현은 문장 원문 아래 묶고, 문장이 바뀌면 빈 줄로 나눈다', () => {
    const result = analyze('결론적으로 이 교육은 직원의 잠재력을 잠금 해제한다. 이 문제에 있어 중요하다.', '일반');
    const digest = hitDigest(result);
    const groups = digest.split('\n\n').slice(1);
    expect(groups[0].startsWith('문장 1 — "결론적으로 이 교육은 직원의 잠재력을 잠금 해제한다."')).toBe(true);
    expect(groups[0].match(/^  - /gm)).toHaveLength(2);
    expect(groups[1].startsWith('문장 2 — "이 문제에 있어 중요하다."')).toBe(true);
    expect(digest.match(/문장 1 — /g)).toHaveLength(1);
  });

  it('무시한 항목은 복사문과 건수에서 빠진다', () => {
    const result = analyze('결론적으로 좋다.', '일반');
    const span = result.spans[0];
    const digest = hitDigest(result, new Set([spanKey(span)]));
    expect(digest).not.toContain(span.text);
    expect(digest.split('\n')[0]).toBe('AI 티 검사: 0점/100자 · 등급 낮음 · 걸린 곳 0개 · 무시로 뺀 지적 1개(전체 1개)');
    expect(digest).toContain('걸린 항목이 없습니다.');
  });

  it('문서 경고가 있으면 목록 아래에 이름과 값을 붙이고, 없으면 절을 만들지 않는다', () => {
    const warned = hitDigest(analyze('그는 갑니다. 그는 봅니다. 그는 잡니다. 그는 먹습니다.'));
    expect(warned).toContain(
      '\n\n문서 경고\n- 같은 종결어미 연속: 같은 종결어미("니다")가 4문장 연속됩니다. 걸린 문장: 1~4번째.\n  처방: 연속된 문장의 끝을 서로 다른 어미로 바꿉니다. 뜻과 말투는 그대로 둡니다.',
    );
    expect(warned.indexOf('문서 경고')).toBeGreaterThan(warned.indexOf('문장 1 — '));
    expect(hitDigest(analyze('결론적으로 좋다.'))).not.toContain('문서 경고');
  });

  it('문서 경고가 둘이면 각 줄 아래에 그 경고의 처방을 붙인다', () => {
    const digest = hitDigest(
      analyze(
        '그는 아침에 갑니다, 그리고 저녁에 옵니다. 그는 밥을 먹습니다, 그리고 이를 닦습니다. 그는 책을 읽습니다, 그리고 잠을 잡니다. 그는 물을 마십니다, 그리고 숨을 쉽니다.',
      ),
    );
    expect(digest).toContain('- 쉼표 포함 문장 비율: ');
    expect(digest).toContain('처방: 쉼표로 이어 붙인 문장 가운데 몇 개는 두 문장으로 끊습니다.');
    expect(digest).toContain('- 같은 종결어미 연속: ');
    expect(digest).toContain('처방: 연속된 문장의 끝을 서로 다른 어미로 바꿉니다.');
    expect(digest.match(/^  처방: /gm)).toHaveLength(2);
  });

  it('같은 말 되풀이 경고에도 처방 줄을 만든다', () => {
    const digest = hitDigest(
      analyze(
        '현대 사회에서 스트레스는 피할 수 없는 문제이다. 많은 사람들이 다양한 방법으로 스트레스를 해소하고 있다. 운동은 스트레스를 줄이는 데 매우 효과적이다.',
      ),
    );
    expect(digest).toContain('- 같은 말 되풀이: ');
    expect(digest).toMatch(/같은 말 되풀이:[^\n]*\n {2}처방: 수치와 고유명사는 그대로 둡니다\./);
    expect(digest).not.toContain('같은 말이 되풀이된 문장은 두 번째부터');
  });

  it('걸린 항목과 문서 경고가 모두 없으면 안내만 남는다', () => {
    const clean = hitDigest(analyze('오늘은 비가 온다. 바람도 분다.'));
    expect(clean).toContain('걸린 항목이 없습니다.');
    expect(clean).not.toContain('문서 경고');
  });

  it('걸린 곳이 없는 글도 머리와 안내를 준다', () => {
    const result = analyze('오늘은 비가 온다.', '일반');
    expect(hitDigest(result)).toBe(`AI 티 검사: ${result.score.per100}점/100자 · 등급 ${result.score.grade} · 걸린 곳 0개\n\n걸린 항목이 없습니다.`);
  });

  it('걸린 곳이 없어도 문서 경고가 있으면 복사할 내용이 있다', () => {
    const result = analyze('첫 번째로 본다. 두 번째로 본다. 세 번째로 본다. 네 번째로 본다. 다섯 번째로 본다. 여섯 번째로 본다.');
    expect(result.spans).toHaveLength(0);
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(hasDigestItems(result)).toBe(true);
  });

  it('걸린 곳과 문서 경고가 모두 없으면 복사할 내용이 없다', () => {
    expect(hasDigestItems(analyze('오늘은 비가 온다. 바람도 분다.'))).toBe(false);
  });

  it('걸린 곳을 모두 무시해도 문서 경고가 남으면 복사할 내용이 있다', () => {
    const result = analyze('그는 갑니다. 그는 봅니다. 그는 잡니다. 그는 먹습니다.');
    const ignored = new Set(result.spans.map(spanKey));
    expect(hasDigestItems(result, ignored)).toBe(true);
  });
});

describe('복사문이 무시한 지적을 밝힌다', () => {
  const result = analyze('결론적으로 좋다. 이 문제에 있어 중요하다.', '일반');

  it('남은 지적과 전체 지적을 함께 적는다', () => {
    const digest = hitDigest(result, new Set([spanKey(result.spans[0]!)]));
    const header = digest.split('\n')[0];
    expect(header).toContain('걸린 곳 1개');
    expect(header).toContain(`무시로 뺀 지적 1개(전체 ${result.spans.length}개)`);
  });

  it('무시로 뺀 지적이 없으면 머리에 그 항목을 만들지 않는다', () => {
    expect(hitDigest(result).split('\n')[0]).not.toContain('무시로 뺀');
  });

  it('모두 무시하면 되살릴 수 있다고 안내한다', () => {
    const digest = hitDigest(result, new Set(result.spans.map((span) => spanKey(span))));
    expect(digest).toContain('걸린 항목이 없습니다.');
    expect(digest).toContain(`무시로 뺀 지적 ${result.spans.length}개는 목록에서 되살릴 수 있습니다.`);
  });
});
