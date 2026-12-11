import { connection } from "next/server";
import { getTranslations } from "next-intl/server";
import { ProjectList } from "@/components/pilot/project-list";

export default async function ProjectsPage() {
  await connection();
  const t = await getTranslations("pilot");
  return (
    <main className="page-width py-12 sm:py-18">
      <h1 className="mb-10 text-4xl font-semibold tracking-tight sm:text-6xl">{t("browse")}</h1>
      <ProjectList />
    </main>
  );
}
