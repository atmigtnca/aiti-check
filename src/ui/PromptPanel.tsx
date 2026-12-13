import { useMemo } from 'react';
import { CopyIcon } from './icons';
import { INTENSITIES, type Intensity, TARGETS, type Target } from '../prompt/promptBuilder';
import { rewritePrompt } from '../prompt/rewritePrompt';
import type { AnalysisState } from '../state/analysisStore';
import { useStore } from '../state/useAnalysisStore';
import { useClipboard } from './useClipboard';

export function PromptPanel({ state }: { state: AnalysisState }) {
  const store = useStore();
  const { status: copyStatus, copy: copyText } = useClipboard();
  const prompt = useMemo(
    () => (state.result ? rewritePrompt(state.result, { target: state.target, intensity: state.intensity, ignored: state.ignored }) : ''),
    [state.result, state.ignored, state.target, state.intensity],
  );

  const copy = () =>
    copyText(prompt, {
      done: '프롬프트를 복사했습니다.',
      failed: '복사하지 못했습니다. 프롬프트를 직접 선택해 복사해 주세요.',
    });

  return (
    <section className="panel panel--prompt" aria-label="프롬프트 만들기">
      <div className="panel-head">
        <h2 id="prompt-title">고쳐 쓰기 프롬프트</h2>
        <p className="panel-note">AI에 그대로 붙여 넣으면 이 진단을 바탕으로 고쳐 씁니다.</p>
      </div>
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
        <button type="button" className="btn btn--primary" onClick={() => void copy()}>
          <CopyIcon size={16} />
          {copyStatus?.tone === 'good' ? '복사됨' : '프롬프트 복사'}
        </button>
      </div>
      <textarea className="prompt" readOnly value={prompt} rows={14} aria-label="고쳐 쓰기 프롬프트" />
    </section>
  );
}
