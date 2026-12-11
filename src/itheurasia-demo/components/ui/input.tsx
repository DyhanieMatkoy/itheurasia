import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "h-11 w-full rounded-xl bg-white/[0.04] border border-white/10 px-3.5 text-sm text-fg placeholder:text-fg-dim outline-none transition-all focus:border-mint/40 focus:bg-white/[0.06] focus:ring-2 focus:ring-mint/15",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Label = ({
  className,
  children,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) => (
  <label
    className={cn("text-xs font-medium text-fg-muted mb-1.5 block", className)}
    {...props}
  >
    {children}
  </label>
);

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "w-full rounded-xl bg-white/[0.04] border border-white/10 px-3.5 py-2.5 text-sm text-fg placeholder:text-fg-dim outline-none transition-all focus:border-mint/40 focus:bg-white/[0.06] focus:ring-2 focus:ring-mint/15 resize-none",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "h-11 w-full rounded-xl bg-white/[0.04] border border-white/10 px-3 text-sm text-fg outline-none transition-all focus:border-mint/40 focus:bg-white/[0.06] focus:ring-2 focus:ring-mint/15",
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = "Select";
