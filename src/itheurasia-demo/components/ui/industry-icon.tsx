"use client";
import * as React from "react";
import {
  Palette,
  ShoppingCart,
  Building2,
  GraduationCap,
  Globe2,
  Cpu,
  Newspaper,
  Plane,
  Landmark,
  type LucideIcon,
} from "lucide-react";
import { Industry } from "@/lib/types";

const MAP: Record<Industry, LucideIcon> = {
  culture: Palette,
  trade: ShoppingCart,
  construction: Building2,
  education: GraduationCap,
  international: Globe2,
  it: Cpu,
  journalism: Newspaper,
  tourism: Plane,
  banking: Landmark,
};

export function IndustryIcon({
  industry,
  className,
  size = 20,
}: {
  industry: Industry;
  className?: string;
  size?: number;
}) {
  const Ic = MAP[industry];
  return <Ic className={className} size={size} />;
}
