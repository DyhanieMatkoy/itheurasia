import { ArrowRight } from "lucide-react";
import { WorldMap } from "./WorldMap";

const HERO_GRADIENT =
  "linear-gradient(112deg, #171c26 0%, #1c222d 22%, #2b323e 40%, #4b525e 58%, #7a818c 76%, #a9aeb6 92%, #b4b9c1 100%)";
const FADE =
  "linear-gradient(90deg, #171c26 0%, #171c26 18%, rgba(23,28,38,0.96) 32%, rgba(23,28,38,0.55) 46%, rgba(23,28,38,0) 60%)";

export function Hero({ onExplore }: { onExplore: () => void }) {
  return (
    <section
      id="eurasia"
      className="relative overflow-hidden"
      style={{ height: "clamp(300px, 23vw, 350px)", background: HERO_GRADIENT }}
    >
      {/* Map (right two-thirds) */}
      <div className="absolute right-0 top-0 hidden h-full w-[64%] md:block">
        <WorldMap className="h-full w-full" />
      </div>
      {/* Dark fade so the copy sits on a solid navy field */}
      <div className="pointer-events-none absolute inset-0" style={{ background: FADE }} />

      <div className="relative mx-auto flex h-full w-full max-w-[1280px] items-center px-4 sm:px-6">
        <div className="max-w-md animate-fade-up">
          <h1 className="text-[48px] font-bold leading-none tracking-tight text-white sm:text-[56px]">Eurasia</h1>
          <p className="mt-4 text-[19px] font-medium leading-snug text-white sm:text-[20px]">
            Connect with manufacturers, exporters,
            <br />
            and buyers across Europe and Asia
          </p>
          <p className="mt-3 text-[15px] text-white/70">Source trusted products from leading industrial regions.</p>
          <div className="mt-5 flex items-center gap-4">
            <button
              onClick={onExplore}
              className="group inline-flex h-10 items-center gap-2 rounded-md bg-brand px-5 text-[14px] font-semibold text-white shadow-card transition-colors hover:bg-brand-dark active:scale-[0.98]"
            >
              Explore suppliers
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
            <a
              href="#trade-shows"
              className="inline-flex h-10 items-center rounded-md border border-white/35 px-4 text-[14px] font-medium text-white transition-colors hover:border-white hover:bg-white/10"
            >
              Trade shows
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
