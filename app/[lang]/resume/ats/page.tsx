import type { Metadata } from "next";
import { JsonLd, breadcrumb, pageMeta } from "@/lib/seo";
import { Resume } from "@/components/sections/resume";

export const metadata: Metadata = pageMeta(
  "Resume (ATS version)",
  "Plain-text style resume of Moh Ravi Dwi Putra for job portals and applicant tracking systems.",
  "/resume/ats",
);

export default function Page() {
  return (
    <>
      <JsonLd data={breadcrumb(["Resume", "/resume"], ["ATS version", "/resume/ats"])} />
      <Resume version="ats" />
    </>
  );
}
