import { useEffect } from 'react';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'error' | 'success' | 'info';
}

interface Props {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

/** Printed labels, one colour each — no translucency, no blur. */
const TONE = {
  error: 'bg-pink text-white',
  success: 'bg-sun text-ink',
  info: 'bg-paper text-ink',
} as const;

export default function Toast({ toast, onDismiss }: Props) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onDismiss, toast.tone === 'error' ? 6500 : 4500);
    return () => clearTimeout(t);
  }, [toast, onDismiss]);

  if (!toast) return null;

  return (
    <div
      role={toast.tone === 'error' ? 'alert' : 'status'}
      aria-live={toast.tone === 'error' ? 'assertive' : 'polite'}
      className="fixed inset-x-4 bottom-6 z-50 mx-auto max-w-md sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2"
    >
      <div
        className={`a-stamp flex items-start gap-3 border-[3px] border-ink px-4 py-3.5 shadow-[6px_6px_0_#111111] ${TONE[toast.tone]}`}
      >
        <p className="flex-1 font-mono text-[0.72rem] leading-relaxed">{toast.text}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="-m-1 p-1 transition hover:opacity-60"
        >
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}
