export function sentenceForClipboard(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}
