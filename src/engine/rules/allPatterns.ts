import { CLAIM_PATTERNS } from './claimPatterns';
import type { PatternSpec } from './patternSpec';
import { TAXONOMY_PATTERNS } from './taxonomy';

export const ALL_PATTERNS: PatternSpec[] = [...TAXONOMY_PATTERNS, ...CLAIM_PATTERNS];
