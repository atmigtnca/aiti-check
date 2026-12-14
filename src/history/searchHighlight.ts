export interface TextSegment {
  text: string;
  hit: boolean;
}

interface DecomposedPiece {
  start: number;
  end: number;
  decomposed: string;
}

function decomposedPieces(text: string): DecomposedPiece[] {
  const pieces: DecomposedPiece[] = [];
  let start = 0;
  for (const character of text) {
    pieces.push({ start, end: start + character.length, decomposed: character.normalize('NFD').toLowerCase() });
    start += character.length;
  }
  return pieces;
}

export function highlightSegments(text: string, query: string): TextSegment[] {
  const needle = query.trim().normalize('NFD').toLowerCase();
  if (needle === '') return [{ text, hit: false }];
  const pieces = decomposedPieces(text);
  const normalizedStarts: number[] = [];
  let normalizedLength = 0;
  for (const piece of pieces) {
    normalizedStarts.push(normalizedLength);
    normalizedLength += piece.decomposed.length;
  }
  normalizedStarts.push(normalizedLength);
  const haystack = pieces.map((piece) => piece.decomposed).join('');
  const originalStartAt = (offset: number): number => {
    let pieceIndex = 0;
    while (pieceIndex + 1 < pieces.length && normalizedStarts[pieceIndex + 1] <= offset) pieceIndex += 1;
    return pieces[pieceIndex].start;
  };
  const originalEndAt = (offset: number): number => {
    let pieceIndex = 0;
    while (pieceIndex + 1 < pieces.length && normalizedStarts[pieceIndex + 1] < offset) pieceIndex += 1;
    return pieces[pieceIndex].end;
  };
  const segments: TextSegment[] = [];
  let cursorOriginal = 0;
  let cursorNormalized = 0;
  let found = haystack.indexOf(needle, cursorNormalized);
  while (found >= 0) {
    const start = Math.max(originalStartAt(found), cursorOriginal);
    const end = Math.max(originalEndAt(found + needle.length), start);
    if (end > start) {
      if (start > cursorOriginal) segments.push({ text: text.slice(cursorOriginal, start), hit: false });
      segments.push({ text: text.slice(start, end), hit: true });
      cursorOriginal = end;
    }
    cursorNormalized = found + needle.length;
    found = haystack.indexOf(needle, cursorNormalized);
  }
  if (cursorOriginal < text.length) segments.push({ text: text.slice(cursorOriginal), hit: false });
  return segments;
}
