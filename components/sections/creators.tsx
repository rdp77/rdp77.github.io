"use client";

import { Tabs } from "radix-ui";
import { TabList, TabTrigger } from "@/components/ui/tabs";
import { ArrowDown, ChevronDown, Eye, Lightbulb, Play, ThumbsUp } from "lucide-react";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { m } from "motion/react";
import { btnPrimary, btnSecondary, Section } from "@/components/ui/primitives";
import { profile } from "@/lib/profile";
import type { Yt } from "@/lib/data/youtube";
import type { Tt } from "@/lib/data/tiktok";
import type { Ig } from "@/lib/data/instagram";
import { SocialIcon } from "@/components/social-icon";
import { Ideas } from "@/components/sections/ideas";
import { useI18n } from "@/components/i18n-provider";
import type { Dict } from "@/lib/i18n/dict";
import { fill, intl } from "@/lib/i18n/format";

const Text = createContext<Dict["creators"] | null>(null);
function useText() {
  const t = useContext(Text);
  if (!t) throw new Error("useText needs Creators");
  return t;
}
const compact = {
  en: new Intl.NumberFormat("en", { notation: "compact" }),
  id: new Intl.NumberFormat("id", { notation: "compact" }),
};
const useNf = () => compact[useI18n().lang];

const link = (l: string) => profile.socials.find((s) => s.label === l)?.href ?? "#";

// Radix unmounts inactive tabs; keep successful responses so switching back doesn't refetch.
const loaded = new Map<string, unknown>();
function useApi<T>(url: string, fallback: T): T | null {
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
function Clamp({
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

function Head({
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

// TikTok: vertical 9:16 cards from the Display API
function TikTok() {
  const t = useText();
  const nf = useNf();
  const tt = useApi<Tt>("/api/tiktok", { videos: [] });
  const videos = tt?.videos ?? [];
  const stats = tt?.stats;
  const live = videos.length > 0 || !!tt?.avatar;
  return (
    <div className="border border-line">
      <Head platform="TikTok" live={live} avatar={tt?.avatar} />
      <div
        className="grid grid-cols-2 border-b border-line text-center text-sm sm:grid-cols-4"
        aria-busy={!tt}
      >
        {(
          [
            [t.videos, stats?.videos],
            [t.followers, stats?.followers],
            [t.following, stats?.following],
            [t.likes, stats?.likes],
          ] as const
        ).map(([l, v]) => (
          <div key={l} className="p-3">
            {!tt ? (
              <p className="mx-auto h-5 w-10 animate-pulse bg-tint" aria-hidden />
            ) : (
              <p className="font-mono">{v != null ? nf.format(v) : "—"}</p>
            )}
            <p className="text-xs text-faint">{l}</p>
          </div>
        ))}
      </div>
      {!tt ? (
        <ul
          className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4"
          role="status"
          aria-label={t.loadingVideos}
        >
          {Array.from({ length: 4 }, (_, i) => (
            <li key={i} className="aspect-[9/16] animate-pulse bg-tint" />
          ))}
        </ul>
      ) : videos.length === 0 ? (
        // Tall enough that the ideas section below doesn't jump into view when the skeleton goes.
        <p className="flex min-h-96 items-center justify-center p-4 text-sm text-muted">
          {live ? t.noPublicVideos : t.videosDown}
        </p>
      ) : (
        <Clamp count={videos.length}>
          <ul className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4">
            {videos.map((v, i) => (
              <li key={v.id}>
                <a
                  href={v.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative block aspect-[9/16] overflow-hidden bg-line"
                >
                  {/* biome-ignore lint/performance/noImgElement: external or OG image */}
                  <img
                    src={v.thumb}
                    alt={v.title}
                    // The first row is on screen right away.
                    loading={i < 4 ? "eager" : "lazy"}
                    className="size-full object-cover transition-transform group-hover:scale-105"
                  />
                  <Play
                    className="absolute top-1/2 left-1/2 size-9 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 drop-shadow transition-opacity group-hover:opacity-100"
                    aria-hidden
                  />
                </a>
                <p className="mt-2 line-clamp-2 text-xs text-muted">{v.title}</p>
                <p className="flex items-center gap-1 text-xs text-faint">
                  <Eye className="size-3" aria-hidden />
                  {nf.format(v.views)}
                </p>
              </li>
            ))}
          </ul>
        </Clamp>
      )}
    </div>
  );
}

// YouTube: sub-tabs for All / Videos / Live / Shorts. Videos & live are 16:9, Shorts 9:16.
type YtVideo = Yt["videos"][number];
const PLAY =
  "absolute top-1/2 left-1/2 size-9 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 drop-shadow transition-opacity group-hover:opacity-100";

function WideGrid({ items }: Readonly<{ items: YtVideo[] }>) {
  const t = useText();
  const nf = useNf();
  const { lang } = useI18n();
  return (
    <Clamp count={items.length} limit={3}>
      <ul className="grid gap-5 p-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((v) => (
          <li key={v.id}>
            <a
              href={`https://www.youtube.com/watch?v=${v.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="group block"
            >
              <div className="relative aspect-video overflow-hidden bg-line">
                {/* biome-ignore lint/performance/noImgElement: external or OG image */}
                <img
                  src={v.thumb}
                  alt=""
                  loading="lazy"
                  className="size-full object-cover transition-transform group-hover:scale-105"
                />
                <Play className={PLAY} aria-hidden />
              </div>
              <p className="mt-3 line-clamp-2 text-sm font-medium group-hover:text-violet">
                {v.title}
              </p>
              <p className="mt-1 flex items-center gap-3 text-xs text-faint">
                <span className="inline-flex items-center gap-1">
                  <Eye size={12} />
                  {fill(t.views, { n: nf.format(v.views) })}
                </span>
                {v.likes != null && (
                  <span className="inline-flex items-center gap-1">
                    <ThumbsUp size={12} />
                    {nf.format(v.likes)}
                  </span>
                )}
                <time dateTime={v.published}>
                  {new Date(v.published).toLocaleDateString(intl[lang], {
                    timeZone: "UTC",
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </time>
              </p>
            </a>
          </li>
        ))}
      </ul>
    </Clamp>
  );
}

function ShortGrid({ items }: Readonly<{ items: YtVideo[] }>) {
  const nf = useNf();
  return (
    <Clamp count={items.length}>
      <ul className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((v) => (
          <li key={v.id}>
            <a
              href={`https://www.youtube.com/shorts/${v.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative block aspect-9/16 overflow-hidden bg-line"
            >
              {/* biome-ignore lint/performance/noImgElement: external or OG image */}
              <img
                src={v.thumb}
                alt={v.title}
                loading="lazy"
                className="size-full object-cover transition-transform group-hover:scale-105"
              />
              <Play className={PLAY} aria-hidden />
            </a>
            <p className="mt-2 line-clamp-2 text-xs text-muted">{v.title}</p>
            <p className="flex items-center gap-1 text-xs text-faint">
              <Eye className="size-3" aria-hidden />
              {nf.format(v.views)}
            </p>
          </li>
        ))}
      </ul>
    </Clamp>
  );
}

function YouTube() {
  const t = useText();
  const yt = useApi<Yt>("/api/youtube", { videos: [], shorts: [], lives: [], avatar: null });
  const videos = yt?.videos ?? [];
  const shorts = yt?.shorts ?? [];
  const lives = yt?.lives ?? [];
  const live = videos.length + shorts.length + lives.length > 0;
  const kinds = [
    { id: "videos", label: t.videos, items: videos, Grid: WideGrid },
    { id: "live", label: t.live, items: lives, Grid: WideGrid },
    { id: "shorts", label: t.shorts, items: shorts, Grid: ShortGrid },
  ] as const;
  return (
    <div className="border border-line">
      <Head platform="YouTube" live={live} avatar={yt?.avatar} />
      {!live ? (
        <p className="p-4 text-sm text-muted">{yt ? t.videosDown : `${t.loadingVideos}…`}</p>
      ) : (
        <Tabs.Root defaultValue="all">
          <Tabs.List
            aria-label={t.ytTypes}
            className="flex flex-wrap gap-2 border-b border-line p-4"
          >
            {[{ id: "all", label: t.all, items: [...videos, ...lives, ...shorts] }, ...kinds].map(
              (k) => (
                <Tabs.Trigger
                  key={k.id}
                  value={k.id}
                  className="min-h-9 border border-line px-3 text-xs font-medium text-muted outline-none hover:text-fg focus-visible:ring-2 focus-visible:ring-violet data-[state=active]:border-fg data-[state=active]:bg-fg data-[state=active]:text-bg"
                >
                  {k.label} <span className="font-mono opacity-70">{k.items.length}</span>
                </Tabs.Trigger>
              ),
            )}
          </Tabs.List>
          <Tabs.Content value="all" tabIndex={-1} className="outline-none">
            {kinds
              .filter((k) => k.items.length > 0)
              .map(({ id, label, items, Grid }, i) => (
                <section key={id} className={i > 0 ? "border-t border-line" : undefined}>
                  <h3 className="px-4 pt-4 text-xs tracking-wide text-faint uppercase">{label}</h3>
                  <Grid items={items} />
                </section>
              ))}
          </Tabs.Content>
          {kinds.map(({ id, items, Grid }) => (
            <Tabs.Content key={id} value={id} tabIndex={-1} className="outline-none">
              {items.length > 0 ? (
                <Grid items={items} />
              ) : (
                <p className="p-4 text-sm text-muted">{t.none[id]}</p>
              )}
            </Tabs.Content>
          ))}
        </Tabs.Root>
      )}
    </div>
  );
}

// Instagram: live profile stats + 4:5 grid (current IG profile grid ratio)
function Instagram() {
  const t = useText();
  const nf = useNf();
  const ig = useApi<Ig>("/api/instagram", { posts: [], avatar: null, stats: null });
  const { posts, avatar, stats } = ig ?? { posts: [], avatar: null, stats: null };
  // stats is non-null only when INSTAGRAM_ACCESS_TOKEN is set and the API answered.
  const live = stats != null;
  return (
    <div className="border border-line">
      <Head platform="Instagram" live={live} avatar={avatar} />
      <div className="grid grid-cols-3 border-b border-line text-center text-sm" aria-busy={!ig}>
        {(
          [
            [t.posts, stats?.posts],
            [t.followers, stats?.followers],
            [t.following, stats?.following],
          ] as const
        ).map(([l, v]) => (
          <div key={l} className="p-3">
            {!ig ? (
              <p className="mx-auto h-5 w-10 animate-pulse bg-tint" aria-hidden />
            ) : (
              <p className="font-mono">{v != null ? nf.format(v) : "—"}</p>
            )}
            <p className="text-xs text-faint">{l}</p>
          </div>
        ))}
      </div>
      {!ig ? (
        <ul
          className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4"
          role="status"
          aria-label={t.loadingPosts}
        >
          {Array.from({ length: 4 }, (_, i) => (
            <li key={i} className="aspect-[4/5] animate-pulse bg-tint" />
          ))}
        </ul>
      ) : posts.length === 0 ? (
        <p className="p-4 text-sm text-muted">{live ? t.noPosts : t.postsDown}</p>
      ) : (
        <Clamp count={posts.length}>
          <ul className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4">
            {posts.map((p) => (
              <li key={p.id}>
                <a
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative block aspect-[4/5] overflow-hidden bg-line"
                >
                  {/* biome-ignore lint/performance/noImgElement: external or OG image */}
                  <img
                    src={p.thumb}
                    alt={p.caption.slice(0, 100)}
                    loading="lazy"
                    // If the thumb proxy fails, hide the broken image, leaving the grey tile.
                    onError={(e) => (e.currentTarget.hidden = true)}
                    className="size-full object-cover transition-transform group-hover:scale-105"
                  />
                </a>
                {p.caption && <p className="mt-2 line-clamp-2 text-xs text-muted">{p.caption}</p>}
                {p.views != null && (
                  <p className="flex items-center gap-1 text-xs text-faint">
                    <Eye className="size-3" aria-hidden />
                    {nf.format(p.views)}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </Clamp>
      )}
    </div>
  );
}

// Replace a tab's `content` with a real embed later; nothing else changes.
export function Creators({ t, v }: Readonly<{ t: Dict["creators"]; v: Dict["validation"] }>) {
  const tabs = [
    { id: "tiktok", label: "TikTok", content: <TikTok /> },
    { id: "youtube", label: "YouTube", content: <YouTube /> },
    { id: "instagram", label: "Instagram", content: <Instagram /> },
  ];
  return (
    <Text value={t}>
      <Section h1 id="creators" title={t.title}>
        <div className="-mt-6 mb-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-xl text-muted">{t.intro}</p>
          <a href="#ideas" className={`${btnSecondary} shrink-0 whitespace-nowrap`}>
            <Lightbulb className="size-4" aria-hidden />
            {t.suggest}
            <ArrowDown className="size-4" aria-hidden />
          </a>
        </div>
        <Tabs.Root defaultValue="tiktok">
          <TabList label={t.platforms}>
            {tabs.map((tab) => (
              <TabTrigger key={tab.id} value={tab.id}>
                {tab.label}
              </TabTrigger>
            ))}
          </TabList>
          {tabs.map((tab) => (
            <Tabs.Content key={tab.id} value={tab.id} tabIndex={-1} className="pt-6 outline-none">
              <m.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              >
                {tab.content}
              </m.div>
            </Tabs.Content>
          ))}
        </Tabs.Root>
        <Ideas t={t.ideas} v={v} />
      </Section>
    </Text>
  );
}
