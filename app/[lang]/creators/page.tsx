import type { Metadata } from "next";
import { JsonLd, breadcrumb, pageMeta } from "@/lib/seo";
import { getDict } from "@/lib/i18n/server";
import { Creators } from "@/components/sections/creators";

export const metadata: Metadata = pageMeta(
  "Creators",
  "Content by Moh Ravi Dwi Putra on YouTube, TikTok and Instagram about software, tech and building in public.",
  "/creators",
);

export default async function Page() {
  const t = await getDict();
  return (
    <>
      <JsonLd data={breadcrumb(["Creators", "/creators"])} />

      <Creators t={t.creators} v={t.validation} />
    </>
  );
}
