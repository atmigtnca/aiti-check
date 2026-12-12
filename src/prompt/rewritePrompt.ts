import type { AnalysisResult } from '../engine/pipeline';
import { PromptExport } from './exportTemplate';
import { DEFAULT_PRESERVE_RULES, type Intensity, MARKUP_PRESERVE_RULES, PromptBuilder, type Target, fixItemsFrom } from './promptBuilder';

export interface RewritePromptOptions {
  target?: Target;
  intensity?: Intensity;
  ignored?: ReadonlySet<string>;
}

export function rewritePrompt(result: AnalysisResult, options: RewritePromptOptions = {}): string {
  const spec = new PromptBuilder()
    .forTarget(options.target ?? 'ChatGPT')
    .withIntensity(options.intensity ?? '보통')
    .inGenre(result.genre)
    .preserving(result.hasMarkup ? [...DEFAULT_PRESERVE_RULES, ...MARKUP_PRESERVE_RULES] : DEFAULT_PRESERVE_RULES)
    .withWarnings(result.warnings)
    .withItems(fixItemsFrom(result, options.ignored))
    .withOriginal(result.text)
    .build();
  return new PromptExport(spec).render();
}
