import { getDict, getLang, pageMetadata } from "@/lib/i18n/server";
import { JsonLd, breadcrumb, profilePage } from "@/lib/seo";
import { About } from "@/components/sections/about";

export const generateMetadata = () => pageMetadata("about", "/about");

export default async function Page() {
  const [lang, dict] = await Promise.all([getLang(), getDict()]);
  return (
    <>
      <JsonLd data={breadcrumb(lang, [dict.seo.about.title, "/about"])} />
      <JsonLd data={profilePage(lang)} />
      <About />
    </>
  );
}
