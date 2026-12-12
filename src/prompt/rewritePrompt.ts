import type { AnalysisResult } from '../engine/pipeline';
import { PromptExport } from './exportTemplate';
import { type Intensity, PromptBuilder, type Target, fixItemsFrom } from './promptBuilder';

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
    .preserving()
    .withWarnings(result.warnings)
    .withItems(fixItemsFrom(result, options.ignored))
    .withOriginal(result.text)
    .build();
  return new PromptExport(spec).render();
}
