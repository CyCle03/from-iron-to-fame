import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

export type ToastKind = 'success' | 'error' | 'info';
export type ToastEntry = { id: number; kind: ToastKind; message: string; time: string };
type ToastContextValue = {
  notify: (message: string, kind?: ToastKind) => void;
  history: ToastEntry[];
  clearHistory: () => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

function formatClock(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastEntry | null>(null);
  const [history, setHistory] = useState<ToastEntry[]>([]);
  const timer = useRef<number | null>(null);

  const dismiss = useCallback(() => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    setToast(null);
  }, []);

  const notify = useCallback((message: string, kind: ToastKind = 'success') => {
    if (timer.current) window.clearTimeout(timer.current);
    const entry: ToastEntry = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      kind,
      message,
      time: formatClock(),
    };
    setToast(entry);
    setHistory((prev) => [entry, ...prev].slice(0, 12));
    timer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const clearHistory = useCallback(() => setHistory([]), []);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  return (
    <ToastContext.Provider value={{ notify, history, clearHistory }}>
      {children}
      <div className="toast-viewport" aria-live="polite" aria-atomic="true">
        {toast && (
          <div className={`toast ${toast.kind}`} role="status" key={toast.id}>
            <span>{toast.kind === 'error' ? '오류' : toast.kind === 'info' ? '안내' : '완료'}</span>
            {toast.message}
            <button aria-label="알림 닫기" onClick={dismiss}>
              ×
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside ToastProvider');
  return context;
}

export function useOptionalToast() {
  return useContext(ToastContext);
}
