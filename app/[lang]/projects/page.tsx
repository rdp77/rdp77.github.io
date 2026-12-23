import type { Metadata } from "next";
import { JsonLd, breadcrumb, pageMeta, projectsList } from "@/lib/seo";
import { content } from "@/lib/i18n/content";
import { getDict, getLang } from "@/lib/i18n/server";
import { Projects } from "@/components/sections/projects";

export const metadata: Metadata = pageMeta(
  "Projects",
  "Selected web, mobile, desktop and networking projects by Moh Ravi Dwi Putra: Laravel, Flutter, Next.js and more.",
  "/projects",
);

export default async function Page() {
  const [lang, dict] = await Promise.all([getLang(), getDict()]);
  return (
    <>
      <JsonLd data={breadcrumb(["Projects", "/projects"])} />
      <JsonLd data={projectsList} />
      <Projects projects={content(lang).projects} t={dict.projects} />
    </>
  );
}
