import type { Span } from '../engine/types';
import { spanKey } from '../prompt/promptBuilder';

const MARK_PREFIX = 'mark';
const HIT_PREFIX = 'hit';

export function markId(span: Pick<Span, 'ruleId' | 'start' | 'end'>): string {
  return `${MARK_PREFIX}-${spanKey(span)}`;
}

export function hitId(span: Pick<Span, 'ruleId' | 'start' | 'end'>): string {
  return `${HIT_PREFIX}-${spanKey(span)}`;
}

export const FLASH_MS = 2400;

export function flashOnce(target: Element | null): void {
  if (!target) return;
  target.classList.add('flash');
  window.setTimeout(() => target.classList.remove('flash'), FLASH_MS);
}
