import { getDict, getLang, pageMetadata } from "@/lib/i18n/server";
import { JsonLd, breadcrumb, contactPage } from "@/lib/seo";
import { Contact } from "@/components/sections/contact";

export const generateMetadata = () => pageMetadata("contact", "/contact");

export default async function Page() {
  const [lang, dict] = await Promise.all([getLang(), getDict()]);
  return (
    <>
      <JsonLd data={breadcrumb(lang, [dict.seo.contact.title, "/contact"])} />
      <JsonLd data={contactPage(lang)} />
      <Contact t={dict.contact} v={dict.validation} />
    </>
  );
}
