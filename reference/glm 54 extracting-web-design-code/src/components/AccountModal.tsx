import { useEffect, useState, type FormEvent } from "react";
import { X } from "lucide-react";

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  onSignIn: (name: string) => void;
}

export function AccountModal({ open, onClose, onSignIn }: AccountModalProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return setError("Please enter your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Please enter a valid work email.");
    onSignIn(name.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Sign in">
      <div className="absolute inset-0 bg-navy/60 animate-overlay" onClick={onClose} />
      <form onSubmit={submit} className="dialog-panel relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-float">
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-ink">
          <X className="h-5 w-5" />
        </button>
        <h2 className="text-[20px] font-bold text-ink">Sign in to Eurasia</h2>
        <p className="mt-1 text-[13px] text-muted">Save suppliers, request quotes and track inquiries.</p>
        <label className="mt-4 block text-[12px] font-medium text-ink">
          Full name
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            placeholder="Anna Petrova"
            className="mt-1 h-10 w-full rounded-md border border-line px-3 text-[14px] text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
        </label>
        <label className="mt-3 block text-[12px] font-medium text-ink">
          Work email
          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(null);
            }}
            placeholder="anna@company.com"
            className="mt-1 h-10 w-full rounded-md border border-line px-3 text-[14px] text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
        </label>
        {error && <p className="mt-2 text-[12px] text-red-600">{error}</p>}
        <button type="submit" className="mt-4 h-10 w-full rounded-md bg-brand text-[14px] font-semibold text-white transition-colors hover:bg-brand-dark active:scale-[0.99]">
          Continue
        </button>
        <p className="mt-3 text-center text-[11px] text-muted">By continuing you agree to the Terms of Service.</p>
      </form>
    </div>
  );
}
