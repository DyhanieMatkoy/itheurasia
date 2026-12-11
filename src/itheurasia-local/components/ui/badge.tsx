import * as React from "react";
import { cn } from "@/lib/utils";

type Tone =
  | "default"
  | "mint"
  | "indigo"
  | "amber"
  | "rose"
  | "culture"
  | "trade"
  | "construction"
  | "education"
  | "international"
  | "it"
  | "journalism"
  | "tourism"
  | "banking";

const tones: Record<Tone, string> = {
  default: "bg-white/[0.08] text-fg-muted border-white/10",
  mint: "bg-mint/15 text-mint border-mint/25",
  indigo: "bg-indigo/15 text-indigo border-indigo/25",
  amber: "bg-amber/15 text-amber border-amber/25",
  rose: "bg-rose/15 text-rose border-rose/25",
  culture: "bg-ind-culture/15 text-ind-culture border-ind-culture/25",
  trade: "bg-ind-trade/15 text-ind-trade border-ind-trade/25",
  construction: "bg-ind-construction/15 text-ind-construction border-ind-construction/25",
  education: "bg-ind-education/15 text-ind-education border-ind-education/25",
  international: "bg-ind-intl/15 text-ind-intl border-ind-intl/25",
  it: "bg-ind-it/15 text-ind-it border-ind-it/25",
  journalism: "bg-ind-journalism/15 text-ind-journalism border-ind-journalism/25",
  tourism: "bg-ind-tourism/15 text-ind-tourism border-ind-tourism/25",
  banking: "bg-ind-banking/15 text-ind-banking border-ind-banking/25",
};

export function Badge({
  children,
  tone = "default",
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border whitespace-nowrap",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
