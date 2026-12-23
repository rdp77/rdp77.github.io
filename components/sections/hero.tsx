import Link from "next/link";
import { Suspense } from "react";
import { profile } from "@/lib/profile";
import { Container, btnPrimary } from "@/components/ui/primitives";
import { Reveal } from "@/components/ui/motion";
import { RoleSwap } from "@/components/ui/role-swap";
import { getStatus } from "@/lib/data/status";
import { Presence } from "@/components/dashboard/presence";
import { langPath } from "@/lib/i18n/config";
import { content } from "@/lib/i18n/content";
import { fill } from "@/lib/i18n/format";
import { getDict, getLang } from "@/lib/i18n/server";

const meta = [
  ["role", profile.role],
  ["handle", `@${profile.handle}`],
  ["region", "Surabaya, Indonesia"],
  ["timezone", "WIB (UTC+7)"],
] as const;

async function StatusPill() {
  const t = (await getDict()).home.services;
  const monitored = (await getStatus()).filter((s) => s.health !== "unmonitored");
  const offline = monitored.filter((s) => s.health === "offline").length;
  const degraded = monitored.filter((s) => s.health === "degraded").length;
  const [text, fg] = offline
    ? [fill(t.offline, { n: offline, total: monitored.length }), "text-bad-fg"]
    : degraded
      ? [fill(t.degraded, { n: degraded, total: monitored.length }), "text-warn-fg"]
      : [t.ok, "text-ok-fg"];
  return (
    <p
      className={`inline-flex items-center gap-2 border border-line bg-bg px-3 py-1.5 font-mono text-xs ${fg}`}
    >
      <span className="pulse-dot size-2 rounded-full bg-current" aria-hidden />
      {text}
    </p>
  );
}

export async function DashboardHero() {
  const [lang, dict] = await Promise.all([getLang(), getDict()]);
  const t = dict.home;
  return (
    <section aria-labelledby="dash-title" className="relative border-b border-line">
      <div className="dash-fade pointer-events-none absolute inset-0" aria-hidden />
      <Container className="relative py-12 md:py-16">
        <Reveal>
          <p className="font-mono text-xs text-faint">
            ~ / <span className="text-fg">{t.path}</span>
          </p>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
            <h1 id="dash-title" className="display text-4xl sm:text-5xl md:text-6xl">
              {profile.name.split(" ").slice(0, -1).join(" ")}{" "}
              <span className="grad">{profile.name.split(" ").slice(-1)}</span>
            </h1>
            <div className="flex flex-col items-start gap-2 md:items-end">
              <Suspense
                fallback={
                  <p className="border border-line bg-bg px-3 py-1.5 font-mono text-xs text-faint">
                    {t.services.checking}
                  </p>
                }
              >
                <StatusPill />
              </Suspense>
              <Presence t={t.presence} />
            </div>
          </div>
          <p className="mt-4 max-w-xl text-muted">{content(lang).tagline}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={langPath(lang, "/contact")} className={btnPrimary}>
              {t.send}
            </Link>
            <Link
              href={langPath(lang, "/projects")}
              className="inline-flex items-center gap-2 rounded-sm border border-line px-5 py-2.5 text-base font-medium transition-colors hover:bg-tint"
            >
              {t.projects}
            </Link>
            <Link
              href={langPath(lang, "/resume")}
              className="inline-flex items-center gap-2 rounded-sm border border-line px-5 py-2.5 text-base font-medium transition-colors hover:bg-tint"
            >
              {t.resume}
            </Link>
          </div>
          <dl className="mt-8 grid grid-cols-2 border border-line bg-bg md:grid-cols-4">
            {meta.map(([k, v]) => (
              <div
                key={k}
                className="min-w-0 border-line p-4 max-md:border-b max-md:odd:border-r max-md:nth-[n+3]:border-b-0 md:border-r md:last:border-r-0"
              >
                <dt className="font-mono text-xs text-faint">{t.meta[k]}</dt>
                <dd className="mt-1 break-words text-sm">{k === "role" ? <RoleSwap /> : v}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </Container>
    </section>
  );
}
