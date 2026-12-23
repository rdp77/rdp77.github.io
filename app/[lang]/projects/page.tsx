import { getDict, getLang, pageMetadata } from "@/lib/i18n/server";
import { JsonLd, breadcrumb, projectsList } from "@/lib/seo";
import { content } from "@/lib/i18n/content";
import { Projects } from "@/components/sections/projects";

export const generateMetadata = () => pageMetadata("projects", "/projects");

export default async function Page() {
  const [lang, dict] = await Promise.all([getLang(), getDict()]);
  return (
    <>
      <JsonLd data={breadcrumb(lang, [dict.seo.projects.title, "/projects"])} />
      <JsonLd data={projectsList(lang)} />
      <Projects projects={content(lang).projects} t={dict.projects} />
    </>
  );
}
