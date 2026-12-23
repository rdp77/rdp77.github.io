import { getLang, pageMetadata } from "@/lib/i18n/server";
import { PrivacyEn } from "@/components/legal/privacy-en";
import { PrivacyId } from "@/components/legal/privacy-id";

export const generateMetadata = () => pageMetadata("privacy", "/privacy");

export default async function Page() {
  return (await getLang()) === "id" ? <PrivacyId /> : <PrivacyEn />;
}
