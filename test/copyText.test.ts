import { describe, expect, it } from 'vitest';
import { sentenceForClipboard } from '../src/ui/copyText';

describe('복사할 문장 다듬기', () => {
  it('여러 공백과 줄바꿈을 한 칸으로 줄인다', () => {
    expect(sentenceForClipboard('첫째 줄\n둘째 줄입니다.')).toBe('첫째 줄 둘째 줄입니다.');
    expect(sentenceForClipboard('  탭\t과  공백  ')).toBe('탭 과 공백');
  });

  it('전각 공백과 줄바꿈만 있는 글은 빈 문자열이 된다', () => {
    expect(sentenceForClipboard('\u3000\u00a0\n\t')).toBe('');
    expect(sentenceForClipboard('')).toBe('');
  });

  it('이미 한 줄인 문장은 그대로 둔다', () => {
    expect(sentenceForClipboard('이 문제에 있어 중요하다.')).toBe('이 문제에 있어 중요하다.');
  });
});
