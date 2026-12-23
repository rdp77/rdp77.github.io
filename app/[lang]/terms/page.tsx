import type { Metadata } from "next";
import { TermsEn } from "@/components/legal/terms-en";
import { TermsId } from "@/components/legal/terms-id";
import { getLang } from "@/lib/i18n/server";
import { siteHost } from "@/lib/profile";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta(
  "Terms of Service",
  `Terms of use for ${siteHost}.`,
  "/terms",
);

export default async function Page() {
  return (await getLang()) === "id" ? <TermsId /> : <TermsEn />;
}
