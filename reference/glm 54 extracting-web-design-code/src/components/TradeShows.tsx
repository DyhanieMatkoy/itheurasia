import { Calendar, MapPin, Ticket } from "lucide-react";
import { categoryLabel, tradeShows, type TradeShow } from "../data/catalog";
import { Flag } from "./Flags";

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", { day: "numeric", month: "short" });
}

export function TradeShows({ onRegister }: { onRegister: (show: TradeShow) => void }) {
  return (
    <section id="trade-shows" className="scroll-mt-[52px] py-12">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-[24px] font-bold text-ink">Upcoming Trade Shows</h2>
            <p className="mt-1 text-[14px] text-muted">Meet Eurasian suppliers in person — request tickets in one click</p>
          </div>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tradeShows.map((t) => (
            <article key={t.id} className="flex flex-col rounded-lg border border-line bg-white p-5 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-float">
              <div className="flex items-start justify-between gap-2">
                <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-md bg-brand-light text-brand">
                  <span className="tabular text-[18px] font-bold leading-none">{formatDate(t.start).split(" ")[0]}</span>
                  <span className="text-[11px] font-semibold uppercase">{formatDate(t.start).split(" ")[1]}</span>
                </div>
                <span className="rounded-full bg-surface px-2.5 py-1 text-[11px] font-medium text-ink">{categoryLabel(t.industry)}</span>
              </div>
              <h3 className="mt-4 text-[16px] font-semibold leading-snug text-ink">{t.name}</h3>
              <ul className="mt-2 space-y-1 text-[13px] text-muted">
                <li className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-brand" />
                  <span className="tabular">
                    {formatDate(t.start)} – {formatDate(t.end)}
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-brand" />
                  <span className="flex items-center gap-1.5">
                    <Flag id={t.flag} /> {t.city}, {t.country}
                  </span>
                </li>
                <li className="text-[12px]">{t.venue}</li>
              </ul>
              <button
                onClick={() => onRegister(t)}
                className="mt-4 inline-flex h-9 items-center justify-center gap-2 rounded-md border border-brand/40 bg-white pt-0 text-[13px] font-semibold text-brand transition-colors hover:bg-brand hover:text-white active:scale-[0.98]"
              >
                <Ticket className="h-4 w-4" /> Request tickets
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
