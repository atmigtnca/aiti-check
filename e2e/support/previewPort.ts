export const PREVIEW_PORT_FIRST = 8100;
export const PREVIEW_PORT_COUNT = 3000;

const fnv1a = (text: string): number => {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash >>> 0;
};

export const previewPortFor = (root: string): number =>
  PREVIEW_PORT_FIRST + (fnv1a(root) % PREVIEW_PORT_COUNT);

export const previewOriginFor = (root: string): string =>
  `http://127.0.0.1:${previewPortFor(root)}`;
