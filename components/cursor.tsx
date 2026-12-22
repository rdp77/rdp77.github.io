"use client";

import { useEffect, useRef } from "react";

const INTERACTIVE =
  "a,button,[role=button],summary,label,select,input,textarea,[data-cursor=hover]";

export function Cursor() {
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const root = document.documentElement;
    const r = ring.current!,
      d = dot.current!;
    root.classList.add("has-cursor");
    let x = -100,
      y = -100,
      rx = x,
      ry = y,
      raf = 0;

    // Runs only while the ring is still catching up; idles at 0 frames once it settles.
    const loop = () => {
      rx += (x - rx) * 0.2;
      ry += (y - ry) * 0.2;
      const settled = Math.abs(x - rx) < 0.1 && Math.abs(y - ry) < 0.1;
      if (settled) {
        rx = x;
        ry = y;
      }
      r.style.transform = `translate3d(${rx}px,${ry}px,0)`;
      d.style.transform = `translate3d(${x}px,${y}px,0)`;
      raf = settled ? 0 : requestAnimationFrame(loop);
    };
    const show = (on: boolean) => {
      r.dataset.on = d.dataset.on = on ? "1" : "0";
      // A release inside an iframe or outside the window never reaches this page.
      if (!on) r.dataset.down = "0";
    };
    // Iframes (Drive, hCaptcha) keep their own pointer events and draw the native cursor.
    const inFrame = (e: PointerEvent) => e.target instanceof HTMLIFrameElement;
    const over = (e: PointerEvent) => {
      if (inFrame(e)) show(false);
    };
    const move = (e: PointerEvent) => {
      if (inFrame(e)) return show(false);
      x = e.clientX;
      y = e.clientY;
      if (!raf) raf = requestAnimationFrame(loop);
      show(true);
      r.dataset.hover = (e.target as Element | null)?.closest?.(INTERACTIVE) ? "1" : "0";
    };
    const down = () => {
      r.dataset.down = "1";
    };
    const up = () => {
      r.dataset.down = "0";
    };
    const leave = () => show(false);

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerover", over, { passive: true });
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    document.addEventListener("pointerleave", leave);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      root.classList.remove("has-cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      document.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <>
      <div ref={ring} className="cursor-pos" aria-hidden>
        <div className="cursor-ring" />
      </div>
      <div ref={dot} className="cursor-pos" aria-hidden>
        <div className="cursor-dot" />
      </div>
    </>
  );
}
