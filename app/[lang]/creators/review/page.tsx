import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Review } from "@/components/ideas-review";
import { getLang } from "@/lib/i18n/server";

export const metadata: Metadata = {
  title: "Review ideas",
  robots: { index: false, follow: false },
};

// Owner-only tool, English only.
export default async function Page() {
  if ((await getLang()) !== "en") notFound();
  return <Review />;
}
