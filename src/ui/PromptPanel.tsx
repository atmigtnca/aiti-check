import { useMemo, useState } from 'react';
import { PromptExport } from '../prompt/exportTemplate';
import { INTENSITIES, type Intensity, PromptBuilder, TARGETS, type Target, fixItemsFrom } from '../prompt/promptBuilder';
import type { AnalysisState } from '../state/analysisStore';
import { useStore } from '../state/useAnalysisStore';

export function PromptPanel({ state }: { state: AnalysisState }) {
  const store = useStore();
  const [copied, setCopied] = useState(false);
  const prompt = useMemo(() => {
    if (!state.result) return '';
    const spec = new PromptBuilder()
      .forTarget(state.target)
      .withIntensity(state.intensity)
      .inGenre(state.genre)
      .preserving()
      .withItems(fixItemsFrom(state.result, state.ignored))
      .withOriginal(state.result.text)
      .build();
    return new PromptExport(spec).render();
  }, [state.result, state.ignored, state.target, state.intensity, state.genre]);

  const copy = async () => {
    await navigator.clipboard.writeText(prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <section className="card">
      <h2>고쳐 쓰기 프롬프트</h2>
      <div className="row">
        <label>
          대상{' '}
          <select value={state.target} onChange={(e) => store.setTarget(e.target.value as Target)}>
            {TARGETS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          강도{' '}
          <select value={state.intensity} onChange={(e) => store.setIntensity(e.target.value as Intensity)}>
            {INTENSITIES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <button type="button" onClick={copy}>
          {copied ? '복사됨' : '복사'}
        </button>
      </div>
      <textarea className="prompt" readOnly value={prompt} rows={14} aria-label="고쳐 쓰기 프롬프트" />
    </section>
  );
}
