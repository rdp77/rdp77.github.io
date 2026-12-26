"use client";

import { Eye, Play, ThumbsUp } from "lucide-react";
import { Tabs } from "radix-ui";
import { Clamp, Head, useApi, useNf, useText } from "@/components/creators/shared";
import { useI18n } from "@/components/i18n-provider";
import type { Yt } from "@/lib/data/youtube";
import { fill, intl } from "@/lib/i18n/format";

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

export function YouTube() {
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
