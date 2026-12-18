import { Coffee, Cpu, Factory, FlaskConical, Shirt, Sofa, type LucideIcon } from "lucide-react";
import { categories, type CategoryId } from "../data/catalog";
import { cn } from "../utils/cn";

const ICONS: Record<CategoryId, LucideIcon> = {
  machinery: Factory,
  electronics: Cpu,
  textiles: Shirt,
  chemicals: FlaskConical,
  home: Sofa,
  food: Coffee,
};

interface CategoryBarProps {
  active: CategoryId | "all";
  onSelect: (category: CategoryId | "all") => void;
}

export function CategoryBar({ active, onSelect }: CategoryBarProps) {
  return (
    <section id="industries" className="scroll-mt-[52px] border-b border-line bg-white">
      <nav className="mx-auto flex w-full max-w-[1280px] items-center gap-1.5 overflow-x-auto px-3 py-3 sm:px-6" aria-label="Industries">
        {categories.map((c) => {
          const Icon = ICONS[c.id];
          const isActive = active === c.id;
          return (
            <button
              key={c.id}
              onClick={() => onSelect(isActive ? "all" : c.id)}
              aria-pressed={isActive}
              className={cn(
                "flex shrink-0 items-center gap-2.5 rounded-md px-3.5 py-2 text-[15px] font-medium transition-colors active:scale-[0.98]",
                isActive ? "bg-brand-light text-brand" : "text-ink hover:bg-surface hover:text-brand",
              )}
            >
              <Icon className="h-5 w-5" strokeWidth={1.8} />
              {c.label}
            </button>
          );
        })}
      </nav>
    </section>
  );
}
