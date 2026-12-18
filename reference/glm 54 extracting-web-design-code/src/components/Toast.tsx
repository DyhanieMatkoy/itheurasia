import { CheckCircle2 } from "lucide-react";

export interface ToastMessage {
  id: number;
  text: string;
}

export function Toast({ toast }: { toast: ToastMessage | null }) {
  if (!toast) return null;
  return (
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      className="animate-toast fixed bottom-6 left-1/2 z-[60] flex max-w-[90vw] items-center gap-2 rounded-md bg-navy px-4 py-3 text-[13px] font-medium text-white shadow-float"
    >
      <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-light" />
      <span>{toast.text}</span>
    </div>
  );
}
