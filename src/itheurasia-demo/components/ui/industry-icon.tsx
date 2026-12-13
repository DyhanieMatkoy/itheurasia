"use client";
import { useIndustries } from "@/lib/industries";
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
  FolderKanban,
  type LucideIcon,
} from "lucide-react";
import { Industry } from "@/lib/types";

const MAP: Record<string, LucideIcon> = {
  Palette, ShoppingCart, Building2, GraduationCap, Globe2, Cpu, Newspaper, Plane, Landmark, FolderKanban,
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
  const { industryIcon, industryColor } = useIndustries();
  const Ic = MAP[industryIcon(industry)] ?? FolderKanban;
  return <Ic style={{color:industryColor(industry)}} className={className} size={size} />;
}
