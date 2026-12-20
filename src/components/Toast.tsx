import { useEffect } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error';
  text: string;
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div
      className="fixed bottom-20 right-4 z-50 flex flex-col gap-2 md:bottom-6 md:right-6"
      role="region"
      aria-label="Notifications"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function ToastItem({ toast, onDismiss }: { toast: ToastMessage; onDismiss: (id: string) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), 3600);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const isErr = toast.type === 'error';
  return (
    <div
      className="flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium shadow-lg"
      style={{
        backgroundColor: 'var(--surface)',
        borderColor: isErr ? 'var(--fat)' : 'var(--accent)',
        color: 'var(--text)',
      }}
    >
      {isErr ? (
        <AlertCircle className="h-4 w-4 shrink-0" style={{ color: 'var(--fat)' }} />
      ) : (
        <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
      )}
      <span className="max-w-xs">{toast.text}</span>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        className="ml-1 rounded p-0.5 opacity-60 hover:opacity-100"
        aria-label="Dismiss notification"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
