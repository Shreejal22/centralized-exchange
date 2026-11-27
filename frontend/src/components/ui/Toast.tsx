import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'error' | 'success' | 'info';
  message: string;
}

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastProps) {
  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function ToastItem({ toast, onDismiss }: { toast: ToastMessage; onDismiss: (id: string) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss(toast.id);
    }, 4500);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const isError = toast.type === 'error';
  const isSuccess = toast.type === 'success';

  return (
    <div
      className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-xl backdrop-blur-md transition-all duration-300 animate-in slide-in-from-bottom-2 ${
        isError
          ? 'bg-[#1c1214] border-[#ef5350]/30 text-rose-200'
          : isSuccess
          ? 'bg-[#0f1d18] border-[#26a69a]/30 text-teal-200'
          : 'bg-[#161a1e] border-[#2b3139] text-zinc-200'
      }`}
    >
      {isError && <AlertCircle className="h-4 w-4 text-[#ef5350] shrink-0 mt-0.5" />}
      {isSuccess && <CheckCircle2 className="h-4 w-4 text-[#26a69a] shrink-0 mt-0.5" />}
      {!isError && !isSuccess && <Info className="h-4 w-4 text-blue-400 shrink-0 mt-0.5" />}

      <div className="flex-1 text-xs leading-relaxed font-sans font-medium">
        {toast.message}
      </div>

      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        className="text-zinc-500 hover:text-white transition-colors p-0.5 rounded"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
