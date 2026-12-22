import Link from "next/link";
import { Suspense } from "react";
import { profile } from "@/lib/profile";
import { Container, btnPrimary } from "@/components/ui/primitives";
import { Reveal } from "@/components/ui/motion";
import { RoleSwap } from "@/components/ui/role-swap";
import { ResumeMenu } from "@/components/resume-menu";
import { getStatus } from "@/lib/data/status";
import { Presence } from "@/components/dashboard/presence";

const meta = [
  ["role", profile.role],
  ["handle", `@${profile.handle}`],
  ["region", "Surabaya, Indonesia"],
  ["timezone", "WIB (UTC+7)"],
];

async function StatusPill() {
  const monitored = (await getStatus()).filter((s) => s.health !== "unmonitored");
  const offline = monitored.filter((s) => s.health === "offline").length;
  const degraded = monitored.filter((s) => s.health === "degraded").length;
  const [text, fg] = offline
    ? [`${offline} of ${monitored.length} services offline`, "text-bad-fg"]
    : degraded
      ? [`${degraded} of ${monitored.length} services degraded`, "text-warn-fg"]
      : ["All systems operational", "text-ok-fg"];
  return (
    <p
      className={`inline-flex items-center gap-2 border border-line bg-bg px-3 py-1.5 font-mono text-xs ${fg}`}
    >
      <span className="pulse-dot size-2 rounded-full bg-current" aria-hidden />
      {text}
    </p>
  );
}

export function DashboardHero() {
  return (
    <section aria-labelledby="dash-title" className="relative border-b border-line">
      <div className="dash-fade pointer-events-none absolute inset-0" aria-hidden />
      <Container className="relative py-12 md:py-16">
        <Reveal>
          <p className="font-mono text-xs text-faint">
            ~ / <span className="text-fg">dashboard</span>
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
                    Checking systems…
                  </p>
                }
              >
                <StatusPill />
              </Suspense>
              <Presence />
            </div>
          </div>
          <p className="mt-4 max-w-xl text-muted">{profile.tagline}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/contact" className={btnPrimary}>
              Send a message
            </Link>
            <Link
              href="/projects"
              className="inline-flex items-center gap-2 rounded-sm border border-line px-5 py-2.5 text-base font-medium transition-colors hover:bg-tint"
            >
              See projects
            </Link>
            <ResumeMenu className="inline-flex items-center gap-2 rounded-sm border border-line px-5 py-2.5 text-base font-medium transition-colors hover:bg-tint">
              View resume
            </ResumeMenu>
          </div>
          <dl className="mt-8 grid grid-cols-2 border border-line bg-bg md:grid-cols-4">
            {meta.map(([k, v]) => (
              <div
                key={k}
                className="min-w-0 border-line p-4 max-md:border-b max-md:odd:border-r max-md:nth-[n+3]:border-b-0 md:border-r md:last:border-r-0"
              >
                <dt className="font-mono text-xs text-faint">{k}</dt>
                <dd className="mt-1 break-words text-sm">{k === "role" ? <RoleSwap /> : v}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </Container>
    </section>
  );
}
