import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AlertTriangleIcon, CheckIcon, XIcon } from './icons';

type ToastTone = 'good' | 'warn';

interface ToastItem {
  readonly id: number;
  readonly tone: ToastTone;
  readonly text: string;
}

interface ToastApi {
  readonly notify: (text: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export const TOAST_MS = 4000;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [item, setItem] = useState<ToastItem | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const nextId = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const dismiss = useCallback(() => {
    window.clearTimeout(timer.current);
    setItem(null);
  }, []);

  const notify = useCallback((text: string, tone: ToastTone = 'good') => {
    nextId.current += 1;
    setItem({ id: nextId.current, tone, text });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setItem(null), TOAST_MS);
  }, []);

  const api = useMemo(() => ({ notify }), [notify]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-host" aria-live="polite">
        {item && (
          <div key={item.id} className={`toast toast--${item.tone}`} role={item.tone === 'warn' ? 'alert' : 'status'} data-testid="toast">
            {item.tone === 'warn' ? <AlertTriangleIcon size={18} /> : <CheckIcon size={18} />}
            <span>{item.text}</span>
            <button type="button" className="btn btn--ghost btn--sm btn--icon toast-close" aria-label="알림 닫기" onClick={dismiss}>
              <XIcon size={16} />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (api === null) throw new Error('ToastProvider가 없습니다.');
  return api;
}
