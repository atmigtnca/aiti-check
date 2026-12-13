import { CLAIM_PATTERNS } from './claimPatterns';
import { CLOSING_PATTERNS } from './closingPatterns';
import type { PatternSpec } from './patternSpec';
import { TAXONOMY_PATTERNS } from './taxonomy';

export const ALL_PATTERNS: PatternSpec[] = [...TAXONOMY_PATTERNS, ...CLAIM_PATTERNS, ...CLOSING_PATTERNS];
