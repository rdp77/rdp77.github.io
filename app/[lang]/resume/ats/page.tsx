import { getDict, getLang, pageMetadata } from "@/lib/i18n/server";
import { JsonLd, breadcrumb } from "@/lib/seo";
import { Resume } from "@/components/sections/resume";

export const generateMetadata = () => pageMetadata("ats", "/resume/ats");

export default async function Page() {
  const [lang, dict] = await Promise.all([getLang(), getDict()]);
  return (
    <>
      <JsonLd
        data={breadcrumb(
          lang,
          [dict.seo.resume.title, "/resume"],
          [dict.seo.ats.crumb, "/resume/ats"],
        )}
      />
      <Resume version="ats" />
    </>
  );
}
