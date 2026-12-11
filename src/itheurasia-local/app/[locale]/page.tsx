import { connection } from "next/server";
import { getTranslations } from "next-intl/server";
import { ArrowDown, ArrowUpRight, MessageSquare, Ticket } from "lucide-react";
import { ProjectList } from "@/components/pilot/project-list";

export default async function LandingPage() {
  await connection();
  const t = await getTranslations("pilot");
  return (
    <main>
      <section className="page-width grid items-stretch gap-8 pt-10 pb-12 md:grid-cols-[minmax(0,1.35fr)_minmax(0,0.8fr)] lg:gap-16 lg:pt-18 lg:pb-16">
        <div className="flex flex-col items-start justify-center py-3 lg:py-8">
          <h1 className="display-heading max-w-[10ch]">{t("title")}</h1>
          <p className="mt-6 max-w-[34rem] text-base leading-relaxed text-muted sm:text-lg">{t("intro")}</p>
          <a className="action mt-7" href="#projects">{t("browse")} <ArrowDown size={17} aria-hidden /></a>
        </div>
        <aside className="pilot-panel flex flex-col justify-end px-5 py-6 sm:px-7 lg:px-9 lg:pt-20 lg:pb-9">
          <ArrowUpRight size={34} strokeWidth={1.4} className="mb-9 text-lime" aria-hidden />
          <h2 className="max-w-[13ch] text-2xl font-semibold leading-tight tracking-tight sm:text-4xl">{t("process")}</h2>
          <ul className="mt-6 divide-y divide-white/20 border-y border-white/20 text-sm">
            <li className="flex items-center gap-3 py-3.5"><Ticket size={17} className="shrink-0 text-lime" aria-hidden />{t("processInvite")}</li>
            <li className="flex items-center gap-3 py-3.5"><MessageSquare size={17} className="shrink-0 text-lime" aria-hidden />{t("processContact")}</li>
          </ul>
        </aside>
      </section>
      <section id="projects" className="page-width pb-14 scroll-mt-6">
        <h2 className="border-t border-ink pt-5 pb-4 text-2xl font-semibold tracking-tight sm:text-3xl">{t("browse")}</h2>
        <ProjectList />
      </section>
    </main>
  );
}
