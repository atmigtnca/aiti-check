import { describe, expect, it } from 'vitest';
import { compare } from '../src/compare/compare';
import { compareDigest } from '../src/compare/compareDigest';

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
    expect(digest).toContain('고친 글에 남은 AI 티: 없음');
  });

  it('남은 규칙이 있으면 건수와 횟수를 적고, 의미 변경·새 티도 함께 적는다', () => {
    const comparison = compare('2024년에 이 문제에 있어 중요하다. 결론적으로 좋다.', '이 문제에 있어 중요하다.', '일반');
    const digest = compareDigest(comparison);
    expect(digest).toContain('고친 글에 남은 AI 티:');
    expect(digest).toContain('회');
    expect(digest).toContain('의미 변경 의심: 숫자 "2024" (문장 1)');
  });

  it('줄어든 항목이 없으면 없음으로 적는다', () => {
    const comparison = compare(CLEAN, CLEAN, '일반');
    const digest = compareDigest(comparison);
    expect(digest).toContain('줄어든 항목: 없음');
    expect(digest).toContain('새로 생긴 항목: 없음');
  });

  it('문서 경고 변화를 한 줄로 적고, 변화가 없으면 줄을 넣지 않는다', () => {
    const comparison = compare('그는 갑니다. 그는 봅니다. 그는 잡니다. 그는 먹습니다.', '그는 갔다. 그녀는 보았다. 아이는 잤다. 우리는 먹었다.');
    const digest = compareDigest(comparison);
    expect(digest).toContain(`문서 신호: ${comparison.warningDeltas.map((delta) => `${delta.name} ${delta.before}→${delta.after}`).join(', ')}`);
    expect(digest).toContain('같은 종결어미 연속 4→0');
    const unchanged = compare('결론적으로 좋다.', '좋다.');
    expect(unchanged.warningDeltas).toEqual([]);
    expect(compareDigest(unchanged)).not.toContain('문서 신호:');
  });
});
