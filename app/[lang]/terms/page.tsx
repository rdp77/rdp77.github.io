import { getLang, pageMetadata } from "@/lib/i18n/server";
import { TermsEn } from "@/components/legal/terms-en";
import { TermsId } from "@/components/legal/terms-id";

export const generateMetadata = () => pageMetadata("terms", "/terms");

export default async function Page() {
  return (await getLang()) === "id" ? <TermsId /> : <TermsEn />;
}
