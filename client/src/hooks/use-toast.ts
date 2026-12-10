import { useContext, useEffect } from "react";
import { ToastContext } from "@/lib/toast-context";

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }

  return context;
}

export function useErrorToast(message?: string) {
  const { showToast } = useToast();

  useEffect(() => {
    if (message) {
      showToast(message, "error");
    }
  }, [message, showToast]);
}
