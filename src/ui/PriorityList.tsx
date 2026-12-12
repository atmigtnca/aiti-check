import type { PrioritySentence } from '../engine/priority';
import { flashOnce, markId } from './markAnchor';
import type { Span } from '../engine/types';

export function PriorityList({ sentences, spansBySentence }: { sentences: PrioritySentence[]; spansBySentence: Map<number, Span[]> }) {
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
          <button key={sentence.number} type="button" onClick={() => jump(sentence)}>
            {sentence.number}번 · 가중치 {sentence.weight} · {sentence.rules.join(', ')}
          </button>
        ))}
      </div>
    </div>
  );
}
