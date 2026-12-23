"use client";

import * as Sentry from "@sentry/nextjs";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { pathLang } from "@/lib/i18n/config";

// Own text: this replaces the root layout, so the provider is gone.
const text = {
  en: {
    title: "Something went wrong",
    body: "An unexpected error occurred. Reload to try again.",
    retry: "Try again",
  },
  id: {
    title: "Ada yang salah",
    body: "Terjadi kesalahan tak terduga. Muat ulang untuk mencoba lagi.",
    retry: "Coba lagi",
  },
};

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const lang = pathLang(usePathname() ?? "/");
  const t = text[lang];
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang={lang}>
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          padding: "8rem 1.5rem",
          maxWidth: 600,
          margin: "0 auto",
        }}
      >
        <h1>{t.title}</h1>
        <p>{t.body}</p>
        <button type="button" onClick={reset} style={{ padding: "0.75rem 1.25rem", minHeight: 44 }}>
          {t.retry}
        </button>
      </body>
    </html>
  );
}
