import type { Metadata } from "next";
import { PrivacyEn } from "@/components/legal/privacy-en";
import { siteHost } from "@/lib/profile";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta(
  "Privacy Policy",
  `How ${siteHost} handles personal data, including data accessed through the TikTok Display API.`,
  "/privacy",
);

export default function Page() {
  return <PrivacyEn />;
}
