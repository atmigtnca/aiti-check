import type { PrioritySentence } from '../engine/priority';
import type { Span } from '../engine/types';
import { focusPrompt } from '../prompt/focusPrompt';
import { flashOnce, markId } from './markAnchor';
import { useClipboard } from './useClipboard';

const PRIORITY_EXCERPT = 34;

export function PriorityList({ sentences, spansBySentence }: { sentences: PrioritySentence[]; spansBySentence: Map<number, Span[]> }) {
  const { status, copy } = useClipboard();
  if (sentences.length === 0) return null;
  const jump = (sentence: PrioritySentence) => {
    const firstSpan = spansBySentence.get(sentence.number)?.[0];
    const mark = firstSpan ? document.getElementById(markId(firstSpan)) : null;
    const target = mark ?? document.getElementById(`sentence-${sentence.number}`);
    flashOnce(target);
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  return (
    <div className="priority" data-testid="priority-sentences">
      <p className="muted">먼저 고칠 문장</p>
      <div className="row">
        {sentences.map((sentence) => (
          <div className="priority-entry" key={sentence.number}>
            <button type="button" onClick={() => jump(sentence)} title={sentence.text}>
              {sentence.number}번 · 가중치 {sentence.weight} · 걸린 곳 {sentence.hits}개 · {sentence.rules.join(', ')}
              <span className="muted"> "{sentence.text.length > PRIORITY_EXCERPT ? `${sentence.text.slice(0, PRIORITY_EXCERPT)}…` : sentence.text}"</span>
            </button>
            <button
              type="button"
              className="link"
              aria-label={`${sentence.number}번 문장만 고치기 프롬프트 복사`}
              onClick={() =>
                void copy(focusPrompt({ sentence: sentence.text, items: sentence.items }), {
                  done: `${sentence.number}번 문장 고치기 프롬프트를 복사했습니다.`,
                  failed: '복사하지 못했습니다. 프롬프트를 직접 선택해 복사해 주세요.',
                })
              }
            >
              이 문장만 고치기
            </button>
          </div>
        ))}
      </div>
      {status && (
        <p role={status.tone === 'warn' ? 'alert' : 'status'} className={status.tone}>
          {status.text}
        </p>
      )}
    </div>
  );
}
