import { useState } from 'react';
import { CopyIcon } from './icons';
import { sentenceForClipboard } from './copyText';
import { useToast } from './toast';

type CopyState = { readonly tone: 'good' | 'warn'; readonly text: string };

const COPIED: CopyState = { tone: 'good', text: '복사했습니다.' };
const FAILED: CopyState = { tone: 'warn', text: '복사하지 못했습니다. 원문에서 직접 골라 복사해 주세요.' };

export function SentenceCopyButton({ text }: { text: string }) {
  const [state, setState] = useState<CopyState | null>(null);
  const { notify } = useToast();

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(sentenceForClipboard(text));
      setState(COPIED);
      notify('문장을 복사했습니다.');
    } catch {
      setState(FAILED);
      notify('문장을 복사하지 못했습니다.', 'warn');
    }
  };

  return (
    <>
      <button type="button" className="btn btn--ghost btn--sm" onClick={() => void copy()}>
        <CopyIcon size={15} />
        문장 복사
      </button>
      {state !== null && (
        <span role={state.tone === 'warn' ? 'alert' : 'status'} className={state.tone}>
          {state.text}
        </span>
      )}
    </>
  );
}
