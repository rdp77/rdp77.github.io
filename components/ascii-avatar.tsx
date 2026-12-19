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

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => 1 - (1 - t) ** 3;

/**
 * Photo shown as ASCII art (made with ascii-magic.com). It decodes in when
 * scrolled into view; hovering (tapping on touch) clears the glyphs in a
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
          if (iv < 1 || v < 1) {
            if (glyph === " " && iv === 1) continue;
            glyph = NOISE[Math.floor(s * 997 + tick) % NOISE.length];
          }
          if (glyph === " ") continue;
          ctx.globalAlpha = v * (iv < 1 ? 0.35 + iv * 0.65 : 1);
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
      draw(now);
      raf = (introOn && intro < 1) || hover !== target ? requestAnimationFrame(frame) : 0;
      if (!raf) last = 0;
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
        if (!entry.isIntersecting) return;
        introOn = true;
        kick();
        io.disconnect();
      },
      { threshold: 0.4 },
    );

    document.fonts.load(`12px ${family}`).finally(() => {
      ro.observe(el);
      io.observe(el);
    });
    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("pointerup", onUp);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("pointerup", onUp);
    };
  }, []);

  return (
    <div
      ref={wrap}
      className={`group relative shrink-0 overflow-hidden rounded-2xl bg-inverse-bg ${className}`}
    >
      {/* Hidden until the canvas has painted, so the photo never flashes first. */}
      <Image
        src="/avatar.webp"
        alt={alt}
        width={200}
        height={200}
        className="absolute inset-0 size-full object-cover opacity-0 group-data-ready:opacity-100"
      />
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full font-mono" />
    </div>
  );
}
