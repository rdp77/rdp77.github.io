import type { Metadata } from "next";
import { PrivacyEn } from "@/components/legal/privacy-en";
import { PrivacyId } from "@/components/legal/privacy-id";
import { getLang } from "@/lib/i18n/server";
import { siteHost } from "@/lib/profile";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta(
  "Privacy Policy",
  `How ${siteHost} handles personal data, including data accessed through the TikTok Display API.`,
  "/privacy",
);

export default async function Page() {
  return (await getLang()) === "id" ? <PrivacyId /> : <PrivacyEn />;
}
