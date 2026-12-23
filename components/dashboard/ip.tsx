"use client";

import { useEffect, useState } from "react";
import { btnSecondary, Card } from "@/components/ui/primitives";
import type { Dict } from "@/lib/i18n/dict";
import { fill } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";

type Info = {
  ip: string | null;
  isp: string | null;
  version: string | null;
  country: string | null;
  countryCode: string | null;
  region: string | null;
  city: string | null;
  timezone: string | null;
};


// Visitor's own public IP + location, from /api/ip (edge headers). Copy as IP only or full block.
export function IpCard({ t }: Readonly<{ t: Dict["home"]["ip"] }>) {
  const [info, setInfo] = useState<Info | null>(null);
  const [v4, setV4] = useState<string | null>(null);
  const [v6, setV6] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch("/api/ip", { cache: "no-store" })
      .then((r) => r.json())
      .then(setInfo)
      .catch(() => setFailed(true));
    const get = (u: string, set: (v: string) => void) =>
      fetch(u)
        .then((r) => r.text())
        .then((t) => set(t.trim()))
        .catch(() => {});
    get("https://api4.ipify.org", setV4);
    get("https://api6.ipify.org", setV6);
  }, []);

  const rows: [string, string | null][] = info
    ? [
        ["IPv4", v4 ?? (info.version === "IPv4" ? info.ip : null)],
        ["IPv6", v6 ?? (info.version === "IPv6" ? info.ip : null)],
        ["ISP", info.isp],
        [t.city, info.city],
        [t.region, info.region],
        [t.country, info.country && `${info.country} (${info.countryCode})`],
        [t.timezone, info.timezone],
      ]
    : [];
  const full = rows
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setMsg(fill(t.copied, { what }));
    } catch {
      setMsg(t.blocked);
    }
    setTimeout(() => setMsg(""), 2500);
  };

  return (
    <Card title={t.title} className="md:col-span-3">
      {failed || (info && !info.ip) ? (
        <p className="border border-dashed border-line p-6 text-sm text-faint">
          {failed ? t.failed : t.none}
        </p>
      ) : !info ? (
        // Heights match the loaded card, so the widgets below don't jump.
        <div
          className="h-[539px] animate-pulse bg-tint sm:h-[390px] lg:h-[278px]"
          role="status"
          aria-label={t.loading}
        />
      ) : (
        <>
          <div className="grid gap-px border border-line bg-line sm:grid-cols-2">
            {rows.slice(0, 2).map(([k, v]) => (
              <div key={k} className="flex min-w-0 flex-col gap-3 bg-bg p-4 sm:p-5">
                <p className="text-xs text-faint">{fill(t.address, { k })}</p>
                <p
                  className={cn(
                    "font-mono text-base tracking-tight break-all sm:text-lg",
                    !v && "text-faint",
                  )}
                >
                  {v ?? t.missing}
                </p>
                {/* Always takes up space: the address can arrive later and must not push the page. */}
                <button
                  type="button"
                  className={cn(btnSecondary, "mt-auto self-start", !v && "invisible")}
                  onClick={() => v && copy(v, k)}
                >
                  {fill(t.copy, { k })}
                </button>
              </div>
            ))}
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 lg:grid-cols-5">
            {rows.slice(2).map(([k, v]) => (
              <div key={k} className="min-w-0">
                <dt className="text-xs text-faint">{k}</dt>
                <dd className="mt-1 text-sm break-words">{v || t.unknown}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button type="button" className={btnSecondary} onClick={() => copy(full, t.details)}>
              {t.copyAll}
            </button>
            <span role="status" className="text-xs text-faint">
              {msg}
            </span>
          </div>
        </>
      )}
      <p className="mt-5 text-xs text-faint">{t.note}</p>
    </Card>
  );
}
