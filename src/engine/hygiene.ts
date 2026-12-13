const FORMAT_BOM_AND_BIDI_CHARS = /[\u00AD\u200B-\u200D\u2060\uFEFF\u202A-\u202E\u2066-\u2069\u200E\u200F]/g;
const UNICODE_TAG_CHARS = /[\u{E0000}-\u{E007F}]/gu;
const SPACE_LIKE_CHARACTERS = /[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000\t]/g;
const UNDERSCORE_EMPHASIS = /(^|[^0-9A-Za-z가-힣])_([^_\n]{1,200})_(?=$|[^0-9A-Za-z가-힣])/gm;

export function sanitize(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .normalize('NFC')
    .replace(FORMAT_BOM_AND_BIDI_CHARS, '')
    .replace(UNICODE_TAG_CHARS, '')
    .replace(/^\t+/gm, (tabs) => '    '.repeat(tabs.length))
    .replace(SPACE_LIKE_CHARACTERS, ' ')
    .replace(UNDERSCORE_EMPHASIS, '$1$2');
}
