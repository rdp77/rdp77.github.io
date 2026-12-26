"use client";

import { ChevronDown } from "lucide-react";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { SocialIcon } from "@/components/social-icon";
import { btnPrimary, btnSecondary } from "@/components/ui/primitives";
import type { Dict } from "@/lib/i18n/dict";
import { fill } from "@/lib/i18n/format";
import { profile } from "@/lib/profile";

export const Text = createContext<Dict["creators"] | null>(null);
export function useText() {
  const t = useContext(Text);
  if (!t) throw new Error("useText needs Creators");
  return t;
}
const compact = {
  en: new Intl.NumberFormat("en", { notation: "compact" }),
  id: new Intl.NumberFormat("id", { notation: "compact" }),
};
export const useNf = () => compact[useI18n().lang];

const link = (l: string) => profile.socials.find((s) => s.label === l)?.href ?? "#";

// Radix unmounts inactive tabs; keep successful responses so switching back doesn't refetch.
const loaded = new Map<string, unknown>();
export function useApi<T>(url: string, fallback: T): T | null {
  const [data, setData] = useState<T | null>(() => (loaded.get(url) as T) ?? null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: fallback only used on error; refetch per url
  useEffect(() => {
    if (loaded.has(url)) return;
    fetch(url)
      .then((r) => r.json())
      .then((j: T) => {
        loaded.set(url, j);
        setData(j);
      })
      .catch(() => setData(fallback));
  }, [url]);
  return data;
}

// Remote channel photo; falls back to the local avatar if it fails to load.
function Avatar({ src }: Readonly<{ src: string }>) {
  const [url, setUrl] = useState(src);
  return (
    // biome-ignore lint/performance/noImgElement: external or OG image
    <img
      src={url}
      alt=""
      width={40}
      height={40}
      onError={() => setUrl("/avatar-400.webp")}
      className="size-10 rounded-full object-cover"
    />
  );
}

// Phones: show the first `limit` items and a "Show all" button, so the ideas section below the
// tabs isn't buried under 12 tall thumbnails. CSS-only hiding, so desktop and SSR are untouched.
const CLAMP: Record<number, string> = {
  3: "max-sm:[&>ul>li:nth-child(n+4)]:hidden",
  6: "max-sm:[&>ul>li:nth-child(n+7)]:hidden",
};
export function Clamp({
  count,
  limit = 6,
  children,
}: Readonly<{ count: number; limit?: 3 | 6; children: React.ReactNode }>) {
  const t = useText();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  if (count <= limit) return <>{children}</>;
  return (
    <div ref={ref} className={open ? undefined : CLAMP[limit]}>
      {children}
      {!open && (
        <div className="px-4 pb-4 sm:hidden">
          <button
            type="button"
            onClick={() => {
              setOpen(true);
              // Keep keyboard users in place: focus the first item that was hidden.
              requestAnimationFrame(() =>
                ref.current?.querySelector<HTMLElement>(`ul>li:nth-child(${limit + 1}) a`)?.focus(),
              );
            }}
            className={`${btnSecondary} w-full`}
          >
            {fill(t.showAll, { n: count })}
            <ChevronDown className="size-4" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}

export function Head({
  platform,
  live,
  avatar,
}: Readonly<{
  platform: string;
  live?: boolean;
  avatar?: string | null;
}>) {
  const t = useText();
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
      {avatar ? (
        <Avatar src={avatar} />
      ) : (
        <span className="grid size-10 place-items-center bg-carbon text-white">
          <SocialIcon label={platform} />
        </span>
      )}
      <div className="min-w-0">
        <p className="font-medium">@{link(platform).split("/").pop()?.replace("@", "")}</p>
        <p className="text-xs text-faint">
          {platform} · {live ? t.latest : t.unavailable}
        </p>
      </div>
      <span className="ml-auto flex items-center gap-3">
        {!live && (
          <span className="rounded-sm bg-carbon px-2 py-0.5 font-mono text-xs text-white">
            {t.soon}
          </span>
        )}
        <a
          href={link(platform)}
          target="_blank"
          rel="noopener noreferrer"
          className={`${btnPrimary} min-h-11 text-sm`}
        >
          {t.follow}
        </a>
      </span>
    </div>
  );
}
