import { useState } from 'react';
import { sentenceForClipboard } from './copyText';

type CopyState = { readonly tone: 'good' | 'warn'; readonly text: string };

const COPIED: CopyState = { tone: 'good', text: '복사했습니다.' };
const FAILED: CopyState = { tone: 'warn', text: '복사하지 못했습니다. 원문에서 직접 골라 복사해 주세요.' };

export function SentenceCopyButton({ text }: { text: string }) {
  const [state, setState] = useState<CopyState | null>(null);

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(sentenceForClipboard(text));
      setState(COPIED);
    } catch {
      setState(FAILED);
    }
  };

  return (
    <>
      <button type="button" onClick={() => void copy()}>
        문장 복사
      </button>
      {state !== null &&
        (state.tone === 'good' ? (
          <>
            {' '}
            <span role="status" className="good">
              {state.text}
            </span>
          </>
        ) : (
          <>
            {' '}
            <span role="alert" className="warn">
              {state.text}
            </span>
          </>
        ))}
    </>
  );
}
