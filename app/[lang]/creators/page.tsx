import { getDict, getLang, pageMetadata } from "@/lib/i18n/server";
import { JsonLd, breadcrumb } from "@/lib/seo";
import { Creators } from "@/components/sections/creators";

export const generateMetadata = () => pageMetadata("creators", "/creators");

export default async function Page() {
  const [lang, dict] = await Promise.all([getLang(), getDict()]);
  return (
    <>
      <JsonLd data={breadcrumb(lang, [dict.seo.creators.title, "/creators"])} />

      <Creators t={dict.creators} v={dict.validation} />
    </>
  );
}
