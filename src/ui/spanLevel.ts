import type { Span } from '../engine/types';

export type HighlightLevel = 's1' | 's2' | 's3';

export const LEVEL_LABELS: readonly { readonly level: HighlightLevel; readonly label: string }[] = [
  { level: 's1', label: '무거운 지적' },
  { level: 's2', label: '보통 지적' },
  { level: 's3', label: '가벼운 지적' },
];

export function highlightLevel(span: Span): HighlightLevel {
  if (span.source === 'lexicon') return span.tier === 'change' ? 's2' : 's3';
  return span.severity === 'S1' ? 's1' : span.severity === 'S2' ? 's2' : 's3';
}

export function plainPrescription(text: string): string {
  return text
    .replace(/\bS1\b/g, '무겁게')
    .replace(/\bS2\b/g, '보통으로')
    .replace(/\bS3\b/g, '가볍게');
}
