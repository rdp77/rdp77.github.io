"use client";

import { useEffect, useRef, useState } from "react";
import { Card, Badge } from "@/components/ui/primitives";
import type { Dict } from "@/lib/i18n/dict";
import { fill } from "@/lib/i18n/format";

type Track = {
  song: string;
  artist: string;
  album: string;
  art: string;
  id: string;
  start: number;
  end: number;
};

const mmss = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

// Live "now playing" via /api/spotify (Spotify Web API, server-side token).
export function SpotifyCard({ t }: Readonly<{ t: Dict["home"]["spotify"] }>) {
  const [track, setTrack] = useState<Track | null>(null);
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(0);
  const [listen, setListen] = useState(false);
  const [noClip, setNoClip] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const trackId = track?.id;
  const query = track ? `${track.artist.split(",")[0]} ${track.song}` : "";

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const sp = await (await fetch("/api/spotify")).json();
        const start = sp.at - sp.progress;
        if (alive) {
          setNow(Date.now());
          setTrack(
            sp.playing
              ? {
                  song: sp.song,
                  artist: sp.artist,
                  album: sp.album,
                  art: sp.art,
                  id: sp.id,
                  start,
                  end: start + sp.duration,
                }
              : null,
          );
        }
      } catch {
        if (alive) setTrack(null);
      } finally {
        if (alive) setReady(true);
      }
    };
    load();
    const poll = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 15_000);
    return () => {
      alive = false;
      clearInterval(poll);
    };
  }, []);

  useEffect(() => {
    if (!track) return;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [track]);

  // Listen-along: autoplay needs a click, so this only runs after the visitor opts in.
  // biome-ignore lint/correctness/useExhaustiveDependencies: query derives from trackId
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    if (!listen || !trackId) {
      a.pause();
      return;
    }
    let alive = true;
    fetch(`/api/spotify/preview?q=${encodeURIComponent(query)}`)
      .then((r) => r.json())
      .then(({ url }) => {
        if (!alive) return;
        setNoClip(!url);
        if (!url) return;
        a.src = url;
        a.play().catch(() => setListen(false));
      })
      .catch(() => alive && setNoClip(true));
    return () => {
      alive = false;
    };
  }, [listen, trackId]);

  const dur = track ? track.end - track.start : 0;
  const pos = track ? Math.min(Math.max(now - track.start, 0), dur) : 0;

  return (
    <Card title="Spotify" className="flex flex-col md:col-span-1">
      {!ready ? (
        // Keys stop React reusing this node for the empty state, which Chrome reports as a layout shift.
        <div
          key="loading"
          className="min-h-64 flex-1 animate-pulse bg-tint"
          role="status"
          aria-label={t.loading}
        />
      ) : !track ? (
        <div
          key="empty"
          className="flex min-h-64 flex-1 flex-col items-center justify-center gap-2 border border-dashed border-line p-6 text-center"
        >
          <span className="size-2 rounded-full bg-faint" aria-hidden />
          <p className="text-sm">{t.idle}</p>
          <p className="text-xs text-faint">{t.source}</p>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <Badge tone="ok">
              <span className="pulse-dot mr-1.5 size-1.5 rounded-full bg-ok-fg" aria-hidden />
              {t.listening}
            </Badge>
            <span className="flex h-4 items-end gap-[3px]" aria-hidden>
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className="eq-bar w-[3px] bg-violet"
                  style={{ animationDelay: `${i * 0.18}s` }}
                />
              ))}
            </span>
          </div>
          {/* biome-ignore lint/performance/noImgElement: external or OG image */}
          <img
            src={track.art}
            alt={fill(t.art, { album: track.album })}
            width={640}
            height={640}
            className="mt-4 aspect-square w-full border border-line object-cover"
          />
          <div className="mt-auto pt-5">
            <p className="text-xs text-faint">{t.playing}</p>
            <a
              href={`https://open.spotify.com/track/${track.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 block truncate text-xl font-light tracking-tight transition-colors hover:text-violet sm:text-2xl"
            >
              {track.song}
            </a>
            <p className="mt-1 truncate text-sm text-muted">{track.artist}</p>
            <p className="truncate text-xs text-faint">{track.album}</p>
            <div
              className="mt-4"
              role="progressbar"
              aria-label={t.progress}
              aria-valuemin={0}
              aria-valuemax={dur}
              aria-valuenow={pos}
            >
              <div className="h-2 bg-line">
                <div
                  className="h-full bg-violet"
                  style={{ width: `${dur ? (pos / dur) * 100 : 0}%` }}
                />
              </div>
              <p className="mt-1.5 flex justify-between font-mono text-xs text-faint tabular-nums">
                <span>{mmss(pos)}</span>
                <span>{mmss(dur)}</span>
              </p>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setListen((v) => !v)}
                aria-pressed={listen}
                className="border border-line px-3 py-1.5 text-xs transition-colors hover:border-violet hover:text-violet focus-visible:outline-2 focus-visible:outline-violet"
              >
                {listen ? t.stop : t.listen}
              </button>
            </div>
            <p className="mt-2 text-xs text-faint" role="status">
              {noClip ? t.noClip : t.clip}
            </p>
            {/* biome-ignore lint/a11y/useMediaCaption: music preview, no spoken content */}
            <audio ref={audio} loop preload="none" />
          </div>
        </>
      )}
    </Card>
  );
}
