import type { Genre } from '../types';
import type { TaxonomyPattern } from './taxonomy';

export interface PatternSpec extends TaxonomyPattern {
  skipGenres?: Genre[];
  excludeContext?: string;
}
