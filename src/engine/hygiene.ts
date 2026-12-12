// 제로폭 문자, BOM, 양방향 제어 문자
const INVISIBLE = /[\u200B-\u200D\u2060\uFEFF\u202A-\u202E\u2066-\u2069\u200E\u200F]/g;
// 유니코드 태그 문자(U+E0000~U+E007F)
const TAG_CHARS = /[\u{E0000}-\u{E007F}]/gu;
// 줄바꿈이 아닌 특수 공백
const SPECIAL_SPACES = /[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000\t]/g;

/** 검사 전에 글을 정리한다: NFC, 보이지 않는 문자 제거, 특수 공백 → 공백, 줄바꿈 LF. */
export function sanitize(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .normalize('NFC')
    .replace(INVISIBLE, '')
    .replace(TAG_CHARS, '')
    .replace(SPECIAL_SPACES, ' ');
}
