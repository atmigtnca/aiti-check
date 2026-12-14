import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { HIT_DIGEST_CHAR_MAX, hitDigest } from '../src/prompt/hitDigest';

const FAMILY = '👨‍👩‍👧‍👦';

function emojiText(sentenceCount: number): string {
  return Array.from({ length: sentenceCount }, (_, i) =>
    `결론적으로 ${FAMILY.repeat(6)} 혁신적인 접근이라고 할 수 있습니다. (${i}번째 기록) 2024년 ${i}건`).join(' ');
}

describe('걸린 항목 복사문 글자 수 기준', () => {
  it('이모지가 많은 글의 복사문이 글자 수 상한 아래이면 문장별 목록을 그대로 둔다', () => {
    const digest = hitDigest(analyze(emojiText(55), '일반'));
    expect([...digest].length).toBeLessThanOrEqual(HIT_DIGEST_CHAR_MAX);
    expect(digest).not.toContain('가지로 묶었습니다');
    expect(digest).toContain('문장 55 —');
    expect(digest).toContain('👨');
  });

  it('이모지가 많은 긴 글의 복사문도 글자 수 상한을 넘지 않고 규칙별로 묶인다', () => {
    const digest = hitDigest(analyze(emojiText(160), '일반'));
    expect([...digest].length).toBeLessThanOrEqual(HIT_DIGEST_CHAR_MAX);
    expect(digest).toContain('가지로 묶었습니다');
  });

  it('한국어만 있는 짧은 글의 복사문은 종전대로 문장별 목록을 둔다', () => {
    const digest = hitDigest(analyze('결론적으로 좋다. 이 문제에 있어 중요하다.', '일반'));
    expect(digest).toContain('문장 ');
    expect(digest).not.toContain('가지로 묶었습니다');
  });
});
