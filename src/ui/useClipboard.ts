import { useEffect, useRef, useState } from 'react';
import { useToast } from './toast';

export interface CopyStatus {
  tone: 'good' | 'warn';
  text: string;
}

export const COPY_STATUS_MS = 2500;

export function useClipboard() {
  const [status, setStatus] = useState<CopyStatus | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const { notify } = useToast();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async (text: string, messages: { done: string; failed: string }): Promise<void> => {
    let copied = false;
    try {
      if (!navigator.clipboard) throw new Error('클립보드를 쓸 수 없습니다.');
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      copied = false;
    }
    setStatus(copied ? { tone: 'good', text: messages.done } : { tone: 'warn', text: messages.failed });
    notify(copied ? messages.done : messages.failed, copied ? 'good' : 'warn');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setStatus(null), COPY_STATUS_MS);
  };

  return { status, copy };
}
