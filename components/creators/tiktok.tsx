"use client";

import { Eye, Play } from "lucide-react";
import { Clamp, Head, useApi, useNf, useText } from "@/components/creators/shared";
import type { Tt } from "@/lib/data/tiktok";

// TikTok: vertical 9:16 cards from the Display API
export function TikTok() {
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
