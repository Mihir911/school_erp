import { AlertCircle, CheckCircle2, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ToastContext,
  type ToastContextValue,
  type ToastVariant,
} from "@/lib/toast-context";
import { cn } from "@/lib/utils";

type ToastItem = {
  id: number;
  message: string;
  variant: ToastVariant;
};

const DEDUPE_WINDOW_MS = 1000;
const MAX_TOASTS = 3;
const TOAST_DURATION_MS: Record<ToastVariant, number> = {
  error: 6000,
  success: 4000,
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const timers = useRef(new Map<number, number>());
  const recentMessages = useRef(new Map<string, number>());

  const dismissToast = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));

    const timer = timers.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const showToast = useCallback(
    (message: string, variant: ToastVariant = "error") => {
      const normalized = message.trim();
      if (!normalized) return;

      const key = `${variant}:${normalized}`;
      const now = Date.now();
      const lastShown = recentMessages.current.get(key);

      if (lastShown !== undefined && now - lastShown < DEDUPE_WINDOW_MS) {
        return;
      }

      recentMessages.current.set(key, now);

      const id = nextId.current;
      nextId.current += 1;

      setToasts((current) =>
        [...current, { id, message: normalized, variant }].slice(
          -MAX_TOASTS,
        ),
      );

      const timer = window.setTimeout(
        () => dismissToast(id),
        TOAST_DURATION_MS[variant],
      );
      timers.current.set(id, timer);
    },
    [dismissToast],
  );

  useEffect(() => {
    const activeTimers = timers.current;

    return () => {
      for (const timer of activeTimers.values()) {
        window.clearTimeout(timer);
      }
      activeTimers.clear();
    };
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({ showToast }),
    [showToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-relevant="additions"
        className="pointer-events-none fixed inset-x-4 top-4 z-[100] flex flex-col items-stretch gap-2 sm:left-auto sm:right-4 sm:w-full sm:max-w-sm"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role={toast.variant === "error" ? "alert" : "status"}
            className={cn(
              "pointer-events-auto flex items-start gap-3 rounded-xl border bg-popover p-3 text-popover-foreground shadow-lg animate-in fade-in-0 slide-in-from-top-2",
              toast.variant === "error" && "border-destructive/30",
              toast.variant === "success" && "border-emerald-600/30",
            )}
          >
            {toast.variant === "error" ? (
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
            ) : (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
            )}
            <p className="min-w-0 flex-1 break-words text-sm">
              {toast.message}
            </p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="-m-1 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-4" />
              <span className="sr-only">Dismiss notification</span>
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
