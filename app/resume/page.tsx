import type { Metadata } from "next";
import { JsonLd, breadcrumb, pageMeta } from "@/lib/seo";
import { Resume } from "@/components/sections/resume";

export const metadata: Metadata = pageMeta(
  "Resume",
  "Resume of Moh Ravi Dwi Putra, a software and forward deployed engineer from Surabaya, Indonesia.",
  "/resume",
);

export default function Page() {
  return (
    <>
      <JsonLd data={breadcrumb(["Resume", "/resume"])} />
      <Resume version="designed" />
    </>
  );
}
