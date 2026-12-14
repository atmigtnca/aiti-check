import type { AnalysisResult } from '../engine/pipeline';
import { fitPromptToLimit } from './compactPrompt';
import { PromptExport } from './exportTemplate';
import { escapeOriginalClose } from './frameEscape';
import { DEFAULT_PRESERVE_RULES, type Intensity, MARKUP_PRESERVE_RULES, PromptBuilder, type Target, fixItemsFrom, spanKey } from './promptBuilder';

export interface RewritePromptOptions {
  target?: Target;
  intensity?: Intensity;
  ignored?: ReadonlySet<string>;
}

export function rewritePrompt(result: AnalysisResult, options: RewritePromptOptions = {}): string {
  const ignored = options.ignored ?? new Set<string>();
  const ignoredCount = result.spans.filter((span) => ignored.has(spanKey(span))).length;
  const target = options.target ?? 'ChatGPT';
  const spec = new PromptBuilder()
    .forTarget(target)
    .withIntensity(options.intensity ?? '보통')
    .inGenre(result.genre)
    .preserving(result.hasMarkup ? [...DEFAULT_PRESERVE_RULES, ...MARKUP_PRESERVE_RULES] : DEFAULT_PRESERVE_RULES)
    .withWarnings(result.warnings)
    .withItems(fixItemsFrom(result, ignored))
    .withIgnoredCount(ignoredCount)
    .withOriginal(escapeOriginalClose(result.text, target))
    .build();
  return fitPromptToLimit(new PromptExport(spec).render(), spec);
}
