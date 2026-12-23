"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/components/i18n-provider";
import { langs, stripLang, switchPath } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

const names = { en: "EN, English", id: "ID, Bahasa Indonesia" };

// Plain links to the same page in the other language. The URL is the only place the choice lives.
export function LangSwitcher({ onNavigate }: Readonly<{ onNavigate: () => void }>) {
  const { lang, t } = useI18n();
  // Rewrites make this "/en/about" on the server and "/about" in the browser; stripped, they match.
  const path = stripLang(usePathname());
  if (path === "/creators/review") return null; // English only
  return (
    <nav aria-label={t.nav.language} className="flex items-center font-mono text-xs">
      {langs.map((l, i) => (
        <span key={l} className="flex items-center">
          {i > 0 && (
            <span aria-hidden className="text-faint">
              /
            </span>
          )}
          <Link
            href={switchPath(l, path)}
            hrefLang={l}
            onClick={onNavigate}
            lang={l}
            aria-label={names[l]}
            aria-current={l === lang ? "true" : undefined}
            className={cn(
              "grid size-11 place-items-center rounded-sm underline-offset-8 focus-visible:outline-2 focus-visible:-outline-offset-2",
              l === lang
                ? "text-fg underline decoration-violet decoration-2"
                : "text-muted hover:bg-tint hover:text-fg",
            )}
          >
            {l.toUpperCase()}
          </Link>
        </span>
      ))}
    </nav>
  );
}
