"use client";

import { Eye } from "lucide-react";
import { Clamp, Head, useApi, useNf, useText } from "@/components/creators/shared";
import type { Ig } from "@/lib/data/instagram";

// Instagram: live profile stats + 4:5 grid (current IG profile grid ratio)
export function Instagram() {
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
