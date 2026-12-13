import type { Target } from './promptBuilder';

const ORIGINAL_CLOSE_TAG = /<\/original\s*>/gi;

export function escapeOriginalClose(text: string, target: Target): string {
  if (target !== 'Claude') return text;
  return text.replace(ORIGINAL_CLOSE_TAG, '&lt;/original&gt;');
}
