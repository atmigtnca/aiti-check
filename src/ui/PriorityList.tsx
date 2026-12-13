import { useMemo } from 'react';
import { PRIORITY_LIMIT, type PrioritySentence } from '../engine/priority';
import type { Span } from '../engine/types';
import { focusPrompts } from '../prompt/focusPrompt';
import type { Intensity, Target } from '../prompt/promptBuilder';
import { flashOnce, markId } from './markAnchor';
import { useClipboard } from './useClipboard';

const PRIORITY_EXCERPT = 34;

interface PriorityListProps {
  sentences: PrioritySentence[];
  spansBySentence: Map<number, Span[]>;
  target: Target;
  intensity: Intensity;
}

interface PriorityEntryProps {
  sentence: PrioritySentence;
  prompt: string;
  onJump: (sentence: PrioritySentence) => void;
  onCopy: (sentence: PrioritySentence) => void;
}

function PriorityEntry({ sentence, prompt, onJump, onCopy }: PriorityEntryProps) {
  return (
    <div className="priority-entry">
      <button type="button" onClick={() => onJump(sentence)} title={sentence.text}>
        {sentence.number}번 · 가중치 {sentence.weight} · 걸린 곳 {sentence.hits}개 · {sentence.rules.join(', ')}
        <span className="muted"> "{sentence.text.length > PRIORITY_EXCERPT ? `${sentence.text.slice(0, PRIORITY_EXCERPT)}…` : sentence.text}"</span>
      </button>
      <button
        type="button"
        className="link"
        aria-label={`${sentence.number}번 문장만 고치기 프롬프트 복사`}
        onClick={() => onCopy(sentence)}
      >
        이 문장만 고치기
      </button>
      <details className="priority-prompt">
        <summary>{sentence.number}번 프롬프트 보기</summary>
        <textarea className="prompt" readOnly rows={10} value={prompt} aria-label={`${sentence.number}번 문장 프롬프트`} />
        <button type="button" onClick={() => onCopy(sentence)}>
          {sentence.number}번 프롬프트 복사
        </button>
      </details>
    </div>
  );
}

export function PriorityList({ sentences, spansBySentence, target, intensity }: PriorityListProps) {
  const { status, copy } = useClipboard();
  const prompts = useMemo(() => focusPrompts(sentences, target, intensity), [sentences, target, intensity]);
  if (sentences.length === 0) return null;
  const jump = (sentence: PrioritySentence) => {
    const firstSpan = spansBySentence.get(sentence.number)?.[0];
    const mark = firstSpan ? document.getElementById(markId(firstSpan)) : null;
    const element = mark ?? document.getElementById(`sentence-${sentence.number}`);
    flashOnce(element);
    element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  const copySentence = (sentence: PrioritySentence) =>
    void copy(prompts.get(sentence.number) ?? '', {
      done: `${sentence.number}번 문장 고치기 프롬프트를 복사했습니다.`,
      failed: '복사하지 못했습니다. 프롬프트를 직접 선택해 복사해 주세요.',
    });
  const visible = sentences.slice(0, PRIORITY_LIMIT);
  const later = sentences.slice(PRIORITY_LIMIT);
  return (
    <div className="priority" data-testid="priority-sentences">
      <p className="muted">
        먼저 고칠 문장 · 걸린 문장 {sentences.length}곳
        {later.length > 0 ? ` 중 가중치 큰 ${visible.length}곳` : ''}
      </p>
      <div className="row">
        {visible.map((sentence) => (
          <PriorityEntry
            key={sentence.number}
            sentence={sentence}
            prompt={prompts.get(sentence.number) ?? ''}
            onJump={jump}
            onCopy={copySentence}
          />
        ))}
      </div>
      {later.length > 0 && (
        <details className="priority-more">
          <summary>나머지 {later.length}문장 더 보기</summary>
          <div className="row">
            {later.map((sentence) => (
              <PriorityEntry
                key={sentence.number}
                sentence={sentence}
                prompt={prompts.get(sentence.number) ?? ''}
                onJump={jump}
                onCopy={copySentence}
              />
            ))}
          </div>
        </details>
      )}
      {status && (
        <p role={status.tone === 'warn' ? 'alert' : 'status'} className={status.tone}>
          {status.text}
        </p>
      )}
    </div>
  );
}
