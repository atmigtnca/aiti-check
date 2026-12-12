import { useEffect, useMemo, useRef, useState } from 'react';
import { PromptExport } from '../prompt/exportTemplate';
import { INTENSITIES, type Intensity, PromptBuilder, TARGETS, type Target, fixItemsFrom } from '../prompt/promptBuilder';
import type { AnalysisState } from '../state/analysisStore';
import { useStore } from '../state/useAnalysisStore';

export function PromptPanel({ state }: { state: AnalysisState }) {
  const store = useStore();
  const [copyStatus, setCopyStatus] = useState<{ tone: 'good' | 'warn'; text: string } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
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
    const announce = (tone: 'good' | 'warn', text: string) => {
      setCopyStatus({ tone, text });
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopyStatus(null), 2500);
    };
    try {
      if (!navigator.clipboard) throw new Error('클립보드를 쓸 수 없습니다.');
      await navigator.clipboard.writeText(prompt);
      announce('good', '프롬프트를 복사했습니다.');
    } catch {
      announce('warn', '복사하지 못했습니다. 프롬프트를 직접 선택해 복사해 주세요.');
    }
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
        <button type="button" onClick={() => void copy()}>
          {copyStatus?.tone === 'good' ? '복사됨' : '복사'}
        </button>
      </div>
      {copyStatus && (
        <p role={copyStatus.tone === 'warn' ? 'alert' : 'status'} className={copyStatus.tone}>
          {copyStatus.text}
        </p>
      )}
      <textarea className="prompt" readOnly value={prompt} rows={14} aria-label="고쳐 쓰기 프롬프트" />
    </section>
  );
}
