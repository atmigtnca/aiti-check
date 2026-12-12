import { describe, expect, it } from 'vitest';
import { normalizeEmail } from '../src/auth/emailAddress';

describe('이메일 주소 정리', () => {
  it('앞뒤 공백과 줄바꿈을 지운다', () => {
    expect(normalizeEmail('  reader@example.com \n')).toBe('reader@example.com');
    expect(normalizeEmail('   ')).toBe('');
  });

  it('붙여넣기로 딸려 온 보이지 않는 글자를 지운다', () => {
    expect(normalizeEmail('re\u200Bader@exa\u200Dmple.com')).toBe('reader@example.com');
    expect(normalizeEmail('\uFEFFreader@example.com\u200B')).toBe('reader@example.com');
  });

  it('전각 글자와 전각 골뱅이를 보통 글자로 바꾼다', () => {
    expect(normalizeEmail('ＲＥＡＤＥＲ＠ＥＸＡＭＰＬＥ．ＣＯＭ')).toBe('reader@example.com');
    expect(normalizeEmail('reader@example.com\u00A0')).toBe('reader@example.com');
  });

  it('대소문자를 하나로 모은다', () => {
    expect(normalizeEmail('Reader@Example.COM')).toBe('reader@example.com');
  });

  it('보이지 않는 글자만 있으면 빈 값이 된다', () => {
    expect(normalizeEmail('\u200B\uFEFF\u200D')).toBe('');
  });
});
