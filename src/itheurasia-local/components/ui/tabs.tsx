"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

export function Tabs({
  tabs,
  active,
  onChange,
  className,
}: {
  tabs: { id: string; label: string }[];
  active: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10 overflow-x-auto no-scrollbar", className)}>
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={cn(
            "px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap",
            active === t.id
              ? "bg-white/[0.1] text-fg shadow-sm"
              : "text-fg-muted hover:text-fg hover:bg-white/[0.04]"
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
