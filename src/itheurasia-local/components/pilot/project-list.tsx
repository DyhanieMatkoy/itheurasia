import { getTranslations } from "next-intl/server";
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/i18n/routing";
import { listProjects } from "@/lib/pilot-db";

export async function ProjectList() {
  const t = await getTranslations("pilot");
  const projects = listProjects();
  return projects.length ? (
    <ul className="border-t border-rule">
      {projects.map((project) => (
        <li key={project.id}>
          <Link href={`/projects/${project.id}`} className="project-row group">
            <span className="project-name break-words text-lg font-semibold leading-snug tracking-tight sm:text-xl">{project.title}</span>
            <span className="project-summary line-clamp-2 break-words text-sm leading-relaxed text-muted">{project.summary}</span>
            <span className="project-kind text-xs font-medium text-pine">
              {project.example ? <span className="inline-block rounded-sm bg-leaf px-2 py-1">{t("example")}</span> : null}
            </span>
            <span className="project-arrow grid size-8 place-items-center rounded-sm border border-field text-pine group-hover:border-pine group-hover:bg-pine group-hover:text-white sm:size-10" aria-hidden="true">
              <ArrowUpRight size={18} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  ) : <p className="border-t border-rule py-6 text-muted">{t("empty")}</p>;
}
