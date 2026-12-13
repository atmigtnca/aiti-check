import { CLAIM_PATTERNS } from './claimPatterns';
import { ASPIRATION_PATTERNS } from './aspirationPatterns';
import { CLOSING_PATTERNS } from './closingPatterns';
import { EFFECT_CLAIM_PATTERNS } from './effectClaimPatterns';
import { SHORT_PROSE_PATTERNS } from './shortProsePatterns';
import type { PatternSpec } from './patternSpec';
import { PROMO_PROSE_PATTERNS } from './promoProsePatterns';
import { RHETORIC_PATTERNS } from './rhetoricPatterns';
import { TAXONOMY_PATTERNS } from './taxonomy';

export const ALL_PATTERNS: PatternSpec[] = [
  ...TAXONOMY_PATTERNS,
  ...CLAIM_PATTERNS,
  ...CLOSING_PATTERNS,
  ...PROMO_PROSE_PATTERNS,
  ...ASPIRATION_PATTERNS,
  ...SHORT_PROSE_PATTERNS,
  ...EFFECT_CLAIM_PATTERNS,
  ...RHETORIC_PATTERNS,
];
