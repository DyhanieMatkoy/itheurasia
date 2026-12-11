"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

export function Avatar({
  src,
  alt,
  size = 36,
  className,
  fallback,
}: {
  src?: string;
  alt: string;
  size?: number;
  className?: string;
  fallback?: string;
}) {
  const [err, setErr] = React.useState(false);
  if (!src || err) {
    return (
      <div
        className={cn(
          "rounded-full bg-white/[0.08] border border-white/10 flex items-center justify-center text-fg-muted font-medium",
          className
        )}
        style={{ width: size, height: size, fontSize: size / 2.5 }}
      >
        {(fallback ?? alt).slice(0, 2)}
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      onError={() => setErr(true)}
      className={cn("rounded-full bg-white/[0.05] object-cover", className)}
      style={{ width: size, height: size }}
    />
  );
}
