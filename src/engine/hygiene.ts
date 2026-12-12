const ZERO_WIDTH_BOM_AND_BIDI = /[\u200B-\u200D\u2060\uFEFF\u202A-\u202E\u2066-\u2069\u200E\u200F]/g;
const UNICODE_TAG_CHARS = /[\u{E0000}-\u{E007F}]/gu;
const SPACE_LIKE_CHARACTERS = /[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000\t]/g;

export function sanitize(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .normalize('NFC')
    .replace(ZERO_WIDTH_BOM_AND_BIDI, '')
    .replace(UNICODE_TAG_CHARS, '')
    .replace(/^\t+/gm, (tabs) => '    '.repeat(tabs.length))
    .replace(SPACE_LIKE_CHARACTERS, ' ');
}
