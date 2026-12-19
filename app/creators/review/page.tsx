import type { Metadata } from "next";
import { Review } from "@/components/ideas-review";

export const metadata: Metadata = {
  title: "Review ideas",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <Review />;
}
