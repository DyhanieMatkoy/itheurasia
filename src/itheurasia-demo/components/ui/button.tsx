"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "outline" | "danger";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary:
    "bg-gradient-to-br from-mint to-indigo text-[#0a0f1f] font-semibold hover:opacity-90 hover:shadow-[0_0_30px_-5px_rgba(124,245,196,0.4)]",
  secondary:
    "bg-white/[0.06] text-fg border border-white/10 hover:bg-white/[0.1] hover:border-white/20",
  ghost: "text-fg-muted hover:text-fg hover:bg-white/[0.05]",
  outline:
    "border border-white/15 text-fg hover:bg-white/[0.04] hover:border-white/25",
  danger:
    "bg-gradient-to-br from-rose to-amber-2 text-[#0a0f1f] font-semibold hover:opacity-90",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-xs rounded-lg gap-1.5",
  md: "h-10 px-4 text-sm rounded-xl gap-2",
  lg: "h-12 px-6 text-base rounded-xl gap-2",
  icon: "h-9 w-9 rounded-lg",
};

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "secondary", size = "md", ...props }, ref) => (
    <button
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-mint/40 disabled:opacity-50 disabled:pointer-events-none select-none",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  )
);
Button.displayName = "Button";
