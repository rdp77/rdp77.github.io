"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { Terminal as TerminalIcon } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";

type Ctx = { open: boolean; setOpen: (v: boolean) => void };
const TerminalCtx = createContext<Ctx>({ open: false, setOpen: () => {} });

export function TerminalProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return <TerminalCtx.Provider value={{ open, setOpen }}>{children}</TerminalCtx.Provider>;
}

export function TerminalFab() {
  const { t } = useI18n();
  const { open, setOpen } = useContext(TerminalCtx);
  const ref = useRef<HTMLButtonElement>(null);
  const was = useRef(false);
  useEffect(() => {
    if (was.current && !open) ref.current?.focus();
    was.current = open;
  }, [open]);
  return (
    <button
      ref={ref}
      type="button"
      onClick={() => setOpen(true)}
      // Warm the lazy panel chunk before the click lands.
      onPointerEnter={() => import("./panel")}
      onFocus={() => import("./panel")}
      aria-label={t.terminal.open}
      className="fixed right-5 bottom-5 z-40 grid size-[45px] place-items-center border border-fg bg-bg text-fg transition-colors md:right-[30px] md:bottom-[30px]"
    >
      <TerminalIcon size={30} strokeWidth={1.5} aria-hidden />
    </button>
  );
}

const Panel = dynamic(() => import("./panel"), { ssr: false });

// The panel (commands, chat, blocks) is only fetched once the visitor opens the terminal.
export function Terminal() {
  const { open, setOpen } = useContext(TerminalCtx);
  const [loaded, setLoaded] = useState(false);
  if (open && !loaded) setLoaded(true);
  return loaded ? <Panel open={open} setOpen={setOpen} /> : null;
}
