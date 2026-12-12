export interface TextSegment {
  text: string;
  hit: boolean;
}

export function highlightSegments(text: string, query: string): TextSegment[] {
  const needle = query.trim().toLowerCase();
  if (needle === '') return [{ text, hit: false }];
  const haystack = text.toLowerCase();
  const segments: TextSegment[] = [];
  let cursor = 0;
  let found = haystack.indexOf(needle);
  while (found >= 0) {
    if (found > cursor) segments.push({ text: text.slice(cursor, found), hit: false });
    segments.push({ text: text.slice(found, found + needle.length), hit: true });
    cursor = found + needle.length;
    found = haystack.indexOf(needle, cursor);
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), hit: false });
  return segments;
}
