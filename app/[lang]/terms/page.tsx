import type { Metadata } from "next";
import { TermsEn } from "@/components/legal/terms-en";
import { siteHost } from "@/lib/profile";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta(
  "Terms of Service",
  `Terms of use for ${siteHost}.`,
  "/terms",
);

export default function Page() {
  return <TermsEn />;
}
