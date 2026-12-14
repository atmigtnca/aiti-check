export const LAZY_FONT_FACES_HREF = '/font-faces-lazy.css';

export function ensureLazyFontFaces(doc: Document): void {
  if (doc.querySelector(`link[rel="stylesheet"][href="${LAZY_FONT_FACES_HREF}"]`)) {
    return;
  }
  const link = doc.createElement('link');
  link.rel = 'stylesheet';
  link.href = LAZY_FONT_FACES_HREF;
  doc.head.appendChild(link);
}
