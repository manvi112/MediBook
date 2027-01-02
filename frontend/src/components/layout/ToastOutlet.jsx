import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { useToast } from '@/context/useToast';

const ToastOutlet = () => {
  const { toast, dismiss } = useToast();
  const isError = toast?.tone === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      className="pointer-events-none absolute bottom-0 left-1/2 z-40 -translate-x-1/2 translate-y-1/2"
    >
      {toast && (
        <div
          key={toast.id}
          className="pointer-events-auto flex max-w-[min(28rem,calc(100vw-2rem))] items-center gap-2.5 rounded-full border border-border bg-card py-2 pr-2 pl-4 text-sm shadow-lg animate-in fade-in slide-in-from-top-1 motion-reduce:animate-none"
        >
          {isError ? (
            <CircleAlert className="size-4 shrink-0 text-destructive" aria-hidden="true" />
          ) : (
            <CircleCheck className="size-4 shrink-0 text-primary" aria-hidden="true" />
          )}
          <span className="min-w-0 truncate">{toast.message}</span>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss notification"
            className="flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};

export default ToastOutlet;
