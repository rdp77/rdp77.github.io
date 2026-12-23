"use client";

import { useI18n } from "@/components/i18n-provider";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const t = useI18n().t.error;
  return (
    <div className="mx-auto max-w-[1200px] px-6 py-32">
      <h1 className="h2 text-4xl">{t.title}</h1>
      <p className="mt-3 text-muted">{t.body}</p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 rounded-sm bg-inverse-bg px-5 py-2.5 text-sm font-medium text-inverse-fg"
      >
        {t.retry}
      </button>
    </div>
  );
}
