import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { spanKey } from '../src/prompt/promptBuilder';
import { hitDigest } from '../src/prompt/hitDigest';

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
    expect(digest.split('\n')[0]).toBe('AI 티 검사: 0점/100자 · 등급 낮음 · 걸린 곳 0개');
    expect(digest).toContain('걸린 항목이 없습니다.');
  });

  it('문서 경고가 있으면 목록 아래에 이름과 값을 붙이고, 없으면 절을 만들지 않는다', () => {
    const warned = hitDigest(analyze('그는 갑니다. 그는 봅니다. 그는 잡니다. 그는 먹습니다.'));
    expect(warned).toContain('\n\n문서 경고\n- 같은 종결어미 연속: 같은 종결어미가 4문장 연속됩니다.');
    expect(warned.indexOf('문서 경고')).toBeGreaterThan(warned.indexOf('문장 1 — '));
    expect(hitDigest(analyze('결론적으로 좋다.'))).not.toContain('문서 경고');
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
});
