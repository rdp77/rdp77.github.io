import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/site-shell";
import { siteUrl } from "@/lib/profile";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Page not found",
  robots: { index: false },
};
export const viewport: Viewport = { themeColor: "#0d0d0d" };

const btn =
  "inline-flex min-h-11 items-center rounded-sm bg-inverse-bg px-5 py-2.5 text-sm font-medium text-inverse-fg";

// Unmatched URLs have no locale, so this one page speaks both languages.
export default function GlobalNotFound() {
  return (
    <SiteShell lang="en">
      <div className="mx-auto max-w-[1200px] px-6 py-32">
        <p className="font-mono text-sm text-faint">404</p>
        <h1 className="h2 mt-2 text-4xl">Page not found</h1>
        <p lang="id" className="mt-2 text-lg text-muted">
          Halaman tidak ditemukan
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/" className={btn}>
            Back to dashboard
          </Link>
          <Link href="/id" lang="id" hrefLang="id" className={btn}>
            Kembali ke dasbor
          </Link>
        </div>
      </div>
    </SiteShell>
  );
}
