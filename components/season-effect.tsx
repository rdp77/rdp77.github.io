"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { getSeason, type Season, seasons } from "@/lib/season";

const KEY = "season-effect";

/** Date-based background effect. Preview any of them with ?season=<name>. */
export function SeasonEffect() {
  const t = useI18n().t.season;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [season, setSeason] = useState<Season | null>(null);
  const [on, setOn] = useState(true);

  // The date is read in the browser: pages are prerendered, so a server date would go stale.
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      const wanted = new URLSearchParams(location.search).get("season");
      const preview = seasons.find((s) => s === wanted);
      setSeason(motion.matches ? null : (preview ?? getSeason(new Date())));
    };
    try {
      setOn(localStorage.getItem(KEY) !== "off");
    } catch {} // Storage blocked: keep the default.
    update();
    motion.addEventListener("change", update);
    // Follows the calendar in a tab left open past midnight, New Year's Eve included.
    const clock = setInterval(update, 60_000);
    return () => {
      motion.removeEventListener("change", update);
      clearInterval(clock);
    };
  }, []);

  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!season || !on || !cv || !ctx) return;
    let w = 0;
    let h = 0;
    let raf = 0;
    let stopped = false;

    const resize = () => {
      const dpr = Math.min(devicePixelRatio, 2);
      w = innerWidth;
      h = innerHeight;
      cv.width = w * dpr;
      cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    addEventListener("resize", resize);

    // Loaded on demand: most days of the year have no effect to draw.
    import("@/components/season-scenes")
      .then(({ scenes }) => {
        if (stopped) return;
        const draw = scenes[season](w, h);
        let last = performance.now();
        // Browsers pause requestAnimationFrame in hidden tabs; the cap hides the gap on return.
        const loop = (now: number) => {
          const dt = Math.max(0, Math.min(now - last, 50)) / 1000;
          last = now;
          ctx.clearRect(0, 0, w, h);
          draw({ ctx, w, h, now: now / 1000, dt });
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
      })
      .catch(() => {}); // Decoration only: a failed download leaves the page as it is.

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      removeEventListener("resize", resize);
    };
  }, [season, on]);

  if (!season) return null;

  const toggle = () => {
    setOn(!on);
    try {
      localStorage.setItem(KEY, on ? "off" : "on");
    } catch {} // Storage blocked: the choice lasts until reload.
  };
  const Icon = on ? Pause : Play;
  const label = on ? t.stop : t.start;

  return (
    <>
      {on && (
        <canvas
          ref={canvas}
          aria-hidden
          className="pointer-events-none fixed inset-0 z-30 size-full"
        />
      )}
      <button
        type="button"
        onClick={toggle}
        aria-label={label}
        title={label}
        className="fixed bottom-5 left-5 z-40 grid size-[45px] place-items-center border border-line bg-bg text-muted transition-colors hover:text-fg md:bottom-[30px] md:left-[30px]"
      >
        <Icon size={18} strokeWidth={1.5} aria-hidden />
      </button>
    </>
  );
}
