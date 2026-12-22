"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { avatarAscii } from "@/lib/avatar-ascii";

// ascii-magic output is a 60×30 grid that maps 1:1 onto the square photo.
const COLS = 60;
const GRID = avatarAscii.split("\n").map((r) => r.padEnd(COLS, " "));
const ROWS = GRID.length;
const NOISE = "$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/|()1{}[]?-_+~<>i!lI;:,^`'.";
const EDGE = 0.14; // width of the scrambling front, as a share of the sweep
const INTRO_MS = 1400;
const HOVER_MS = 650;
const DROPS = 7; // idle "digital rain" streams falling through the art
const IDLE_FPS = 30;

type Drop = { col: number; head: number; speed: number; len: number };
const spawn = (d: Drop, fresh: boolean) => {
  d.col = Math.floor(Math.random() * COLS);
  d.head = fresh ? -Math.random() * ROWS * 1.5 : -Math.random() * ROWS * 0.6;
  d.speed = 9 + Math.random() * 12; // rows per second
  d.len = 5 + Math.floor(Math.random() * 8);
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => 1 - (1 - t) ** 3;
// Cheap deterministic 0–1 hash for the sparse idle glyph flicker.
const hash = (i: number, t: number) => {
  const x = Math.sin(i * 12.9898 + t * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Photo shown as ASCII art (made with ascii-magic.com). It decodes in when
 * scrolled into view, then keeps a quiet Matrix-style rain and glyph flicker
 * running while idle (paused off-screen, in background tabs and for reduced
 * motion); hovering (tapping on touch) clears the glyphs in a
 * ripple from the pointer to reveal the real photo, and leaving rebuilds them.
 * Drawn on a canvas so each glyph sits in an exact, pixel-snapped grid cell
 * aligned with the photo underneath, whatever the box size.
 */
export function AsciiAvatar({ alt, className = "" }: { alt: string; className?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = wrap.current;
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!el || !cv || !ctx) return;

    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const seed = Float32Array.from({ length: COLS * ROWS }, Math.random);
    const style = getComputedStyle(el);
    const bg = style.getPropertyValue("--inverse-bg").trim() || "#f5f5f5";
    const fg = style.getPropertyValue("--inverse-fg").trim() || "#0d0d0d";
    const family = getComputedStyle(cv).fontFamily;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let intro = reduce ? 1 : 0;
    let introOn = reduce;
    let hover = 0;
    let target = 0;
    let ox = COLS / 2;
    let oy = ROWS / 2;
    let raf = 0;
    let last = 0;
    let lastDraw = 0;
    let inView = false;
    const drops: Drop[] = Array.from({ length: DROPS }, () => {
      const d = { col: 0, head: 0, speed: 0, len: 0 };
      spawn(d, true);
      return d;
    });
    const rain = new Float32Array(COLS * ROWS);
    // Idle animation runs only once the art is settled, visible and not fully hovered away.
    const idle = () =>
      !reduce && intro === 1 && hover < 1 && inView && document.visibilityState === "visible";

    const draw = (now: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const cw = w / COLS;
      const ch = h / ROWS;
      ctx.font = `${Math.min(ch / 1.2, cw / 0.6)}px ${family}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const p = ease(hover);
      const q = intro;
      const tick = Math.floor(now / 60);
      // Farthest corner from the ripple origin, in square units (a cell is 1×2 tall).
      const maxD = Math.hypot(Math.max(ox, COLS - ox), Math.max(oy, ROWS - oy) * 2);
      const snap = (v: number) => Math.round(v * dpr) / dpr;
      const raining = idle();
      const flick = Math.floor(now / 90);

      for (let r = 0; r < ROWS; r++) {
        const y0 = snap(r * ch);
        const y1 = snap((r + 1) * ch);
        for (let c = 0; c < COLS; c++) {
          const i = r * COLS + c;
          const s = seed[i];
          // Hover: 1 = cell covers the photo, 0 = cleared.
          const d = (Math.hypot(c + 0.5 - ox, (r + 0.5 - oy) * 2) / maxD) * 0.88 + s * 0.12;
          const v = p === 0 ? 1 : clamp01((d + EDGE - p * (1 + EDGE)) / EDGE);
          if (v === 0) continue;
          const x0 = snap(c * cw);
          const x1 = snap((c + 1) * cw);
          ctx.globalAlpha = v;
          ctx.fillStyle = bg;
          ctx.fillRect(x0, y0, x1 - x0, y1 - y0);

          // Intro: rows decode top to bottom through random glyphs.
          const di = (r / ROWS) * 0.85 + s * 0.15;
          const iv = clamp01((q * (1 + EDGE) - di) / EDGE);
          if (iv === 0) continue;
          let glyph = GRID[r][c];
          let alpha = v * (iv < 1 ? 0.35 + iv * 0.65 : 1);
          if (iv < 1 || v < 1) {
            if (glyph === " " && iv === 1) continue;
            glyph = NOISE[Math.floor(s * 997 + tick) % NOISE.length];
          } else if (raining) {
            const rn = rain[i];
            const blank = glyph === " ";
            if (rn > 0) {
              // Head and upper trail scramble; the tail settles back to the real glyph.
              if (blank || rn > 0.35)
                glyph = NOISE[Math.floor(s * 997 + tick * 3 + r) % NOISE.length];
              if (blank) alpha = rn * 0.45;
            } else if (!blank && hash(i, flick) < 0.006) {
              glyph = NOISE[Math.floor(s * 997 + flick) % NOISE.length];
            }
          }
          if (glyph === " ") continue;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = fg;
          ctx.fillText(glyph, (x0 + x1) / 2, (y0 + y1) / 2);
        }
      }
      ctx.globalAlpha = 1;
    };

    const frame = (now: number) => {
      const dt = last ? now - last : 16;
      last = now;
      if (introOn && intro < 1) intro = Math.min(1, intro + dt / INTRO_MS);
      if (hover !== target) {
        const step = dt / HOVER_MS;
        hover = target > hover ? Math.min(target, hover + step) : Math.max(target, hover - step);
      }
      const transitioning = (introOn && intro < 1) || hover !== target;
      const raining = idle();
      if (raining) {
        rain.fill(0);
        for (const d of drops) {
          d.head += (d.speed * dt) / 1000;
          if (d.head - d.len > ROWS) spawn(d, false);
          const top = Math.floor(d.head);
          for (let k = 0; k < d.len; k++) {
            const r = top - k;
            if (r < 0 || r >= ROWS) continue;
            const j = r * COLS + d.col;
            rain[j] = Math.max(rain[j], 1 - k / d.len);
          }
        }
      }
      // Transitions draw every frame; the idle rain is capped to save battery.
      if (transitioning || now - lastDraw >= 1000 / IDLE_FPS - 1) {
        draw(now);
        lastDraw = now;
      }
      raf = transitioning || raining ? requestAnimationFrame(frame) : 0;
      if (!raf) {
        last = 0;
        draw(now); // leave a clean, rain-free frame behind
      }
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const resize = () => {
      const r = el.getBoundingClientRect();
      w = r.width;
      h = r.height;
      dpr = window.devicePixelRatio || 1;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      draw(performance.now());
      el.dataset.ready = "";
    };

    const aim = (e: PointerEvent, to: number) => {
      const r = el.getBoundingClientRect();
      ox = ((e.clientX - r.left) / r.width) * COLS;
      oy = ((e.clientY - r.top) / r.height) * ROWS;
      target = to;
      if (reduce) hover = to;
      kick();
    };
    const onEnter = (e: PointerEvent) => e.pointerType === "mouse" && aim(e, 1);
    const onLeave = (e: PointerEvent) => e.pointerType === "mouse" && aim(e, 0);
    const onUp = (e: PointerEvent) => e.pointerType !== "mouse" && aim(e, target ? 0 : 1);

    const ro = new ResizeObserver(resize);
    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) introOn = true;
        kick();
      },
      { threshold: 0.4 },
    );
    const onVisibility = () => kick();
    document.addEventListener("visibilitychange", onVisibility);

    let disposed = false;
    // Wait for the primary mono face only: next/font's "… Fallback" face is
    // local("Arial"), which rejects with NetworkError where Arial isn't installed.
    // A failed load is fine — the canvas just falls back to the next family.
    const primary = family.split(",")[0].trim();
    const fontReady = document.fonts.load(`12px ${primary}`).catch(() => undefined);
    fontReady.then(() => {
      // Effect may have been torn down (StrictMode, fast navigation) before fonts loaded.
      if (disposed) return;
      ro.observe(el);
      io.observe(el);
    });
    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("pointerup", onUp);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("pointerup", onUp);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div
      ref={wrap}
      className={`group relative shrink-0 overflow-hidden rounded-2xl bg-inverse-bg ${className}`}
    >
      {/* Hidden until the canvas has painted, so the photo never flashes first. */}
      <Image
        src="/avatar-400.webp"
        alt={alt}
        width={200}
        height={200}
        className="absolute inset-0 size-full object-cover opacity-0 group-data-ready:opacity-100"
      />
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full font-mono" />
    </div>
  );
}
