import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/i18n/routing";
import { getProject } from "@/lib/pilot-db";
import { basePath } from "@/lib/pilot-request";
import { LeadForm } from "@/components/pilot/lead-form";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const project = getProject(id);
  if (!project) notFound();
  const t = await getTranslations("pilot");
  return (
    <main className="page-width py-10 sm:py-14">
      <Link href="/projects" className="inline-flex items-center gap-2 text-sm font-semibold text-pine hover:underline">
        <ArrowLeft size={17} aria-hidden /> {t("browse")}
      </Link>
      <div className="mt-6 grid items-start gap-8 border-t border-ink pt-7 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-14 lg:pt-12">
        <article className="min-w-0">
          {Boolean(project.example) && <span className="mb-5 inline-block rounded-sm bg-leaf px-2 py-1 text-xs font-semibold text-pine">{t("example")}</span>}
          <h1 className="text-balance break-words text-4xl font-semibold leading-[1.05] tracking-[-0.06em] sm:text-6xl">{project.title}</h1>
          <p className="mt-6 max-w-2xl whitespace-pre-wrap break-words text-lg leading-relaxed text-muted">{project.summary}</p>
        </article>
        <LeadForm projectId={project.id} endpoint={`${basePath}/api/leads`} />
      </div>
    </main>
  );
}
