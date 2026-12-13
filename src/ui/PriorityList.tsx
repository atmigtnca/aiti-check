import { useMemo, useState } from 'react';
import { CopyIcon } from './icons';
import { PRIORITY_LIMIT, type PrioritySentence } from '../engine/priority';
import type { Span } from '../engine/types';
import { focusPrompts } from '../prompt/focusPrompt';
import type { Intensity, Target } from '../prompt/promptBuilder';
import { Disclosure } from './Disclosure';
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
  const excerpt = sentence.text.length > PRIORITY_EXCERPT ? `${sentence.text.slice(0, PRIORITY_EXCERPT)}…` : sentence.text;
  return (
    <div className="priority-entry">
      <button type="button" className="priority-jump" onClick={() => onJump(sentence)} title={sentence.text}>
        {sentence.number}번 · “{excerpt}”
      </button>
      <p className="priority-meta">
        {sentence.number}번 · 가중치 {sentence.weight} · 걸린 곳 {sentence.hits}개 · {sentence.rules.join(', ')}
      </p>
      <div className="row">
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          aria-label={`${sentence.number}번 문장만 고치기 프롬프트 복사`}
          onClick={() => onCopy(sentence)}
        >
          <CopyIcon size={15} />
          이 문장만 고치기
        </button>
        <Disclosure className="priority-prompt" label={`${sentence.number}번 프롬프트 보기`}>
          <textarea className="prompt" readOnly rows={10} value={prompt} aria-label={`${sentence.number}번 문장 프롬프트`} />
          <button type="button" className="btn btn--secondary btn--sm" onClick={() => onCopy(sentence)}>
            {sentence.number}번 프롬프트 복사
          </button>
        </Disclosure>
      </div>
    </div>
  );
}

export function PriorityList({ sentences, spansBySentence, target, intensity }: PriorityListProps) {
  const { copy } = useClipboard();
  const [moreOpen, setMoreOpen] = useState(false);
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
      <p className="priority-head">
        먼저 고칠 문장 · 걸린 문장 {sentences.length}곳
        {later.length > 0 ? ` 중 가중치 큰 ${visible.length}곳` : ''}
      </p>
      <div className="priority-list">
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
        <div className="priority-more">
          <button type="button" className="disclosure-trigger" aria-expanded={moreOpen} onClick={() => setMoreOpen((open) => !open)}>
            나머지 {later.length}문장 더 보기
          </button>
          <div className="priority-later" hidden={!moreOpen}>
            <div className="priority-list">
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
          </div>
        </div>
      )}
    </div>
  );
}
