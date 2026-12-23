import { getGithub } from "@/lib/data/github";
import { Card, Stat } from "@/components/ui/primitives";
import { Heatmap } from "@/components/ui/heatmap";
import { profile } from "@/lib/profile";
import { Counter, Bar } from "@/components/ui/motion";
import { fill, intl, localCount } from "@/lib/i18n/format";
import { getDict, getLang } from "@/lib/i18n/server";
import { ActivityTabs } from "./activity";

export async function GithubCard() {
  const [lang, dict] = await Promise.all([getLang(), getDict()]);
  const t = dict.home.github;
  const { data: d, sample } = await getGithub();
  const fmt = (iso: string, o: Intl.DateTimeFormatOptions) =>
    new Date(iso).toLocaleDateString(intl[lang], { timeZone: "UTC", ...o });
  return (
    <Card
      title={t.title}
      sample={sample && dict.home.sample}
      className="md:col-span-3"
      action={
        <a
          href={`https://github.com/${profile.github}`}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-xs text-muted hover:text-fg hover:underline"
        >
          @{profile.github} ↗
        </a>
      }
    >
      <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-4 sm:gap-x-6">
        <Stat label={t.stars}>
          <Counter value={d.stars} />
        </Stat>
        <Stat label={t.followers}>
          <Counter value={d.followers} />
        </Stat>
        <Stat label={t.repos}>
          <Counter value={d.repos} />
        </Stat>
        <Stat label={t.joined}>
          {fmt(d.joined, { month: "short", year: "numeric" })}{" "}
          <span className="font-mono text-xs text-muted">
            · {fill(t.years, { n: d.joinedYears })}
          </span>
        </Stat>
      </div>
      <div className="mt-6">
        <Heatmap
          weeks={d.weeks.map((w) => w.map((c) => ({ ...c, label: localCount(c.label, lang) })))}
          hint={fill(t.year, { n: d.total })}
          aria={d.total ? `${t.graph}, ${fill(t.year, { n: d.total })}` : t.graph}
          t={dict.home.heatmap}
        />
      </div>
      <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-5 border-t border-line pt-6 sm:grid-cols-4 sm:gap-x-6">
        <Stat label={t.current}>
          {d.streak.current} <span className="font-mono text-xs text-muted">{t.days}</span>
        </Stat>
        <Stat label={t.longest}>
          {d.streak.longest} <span className="font-mono text-xs text-muted">{t.days}</span>
        </Stat>
        <Stat label={t.busiest}>
          {d.busiest.count}{" "}
          <span className="font-mono text-xs text-muted">
            · {fmt(d.busiest.date, { month: "short", day: "numeric" })}
          </span>
        </Stat>
        <Stat label={t.reviews}>
          {d.mix.reviews + d.mix.prs}{" "}
          <span className="font-mono text-xs text-muted">{t.thisYear}</span>
        </Stat>
      </div>
      <div className="mt-6 grid gap-8 sm:grid-cols-3">
        <div>
          <p className="mb-2 text-xs text-faint">{t.languages}</p>
          <ul className="space-y-2">
            {d.languages.map((l) => (
              <li key={l.name} className="text-sm">
                <div className="mb-1 flex justify-between">
                  <span>{l.name}</span>
                  <span className="font-mono text-xs text-muted">{l.percent}%</span>
                </div>
                <Bar percent={l.percent} />
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-2 text-xs text-faint">{t.mix}</p>
          <ul className="space-y-2 text-sm">
            {(
              [
                [t.commits, d.mix.commits],
                [t.prs, d.mix.prs],
                [t.codeReviews, d.mix.reviews],
                [t.issues, d.mix.issues],
              ] as const
            ).map(([k, v]) => (
              <li key={k} className="flex justify-between">
                <span>{k}</span>
                <span className="font-mono text-xs text-muted">{v}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-2 text-xs text-faint">{t.topRepos}</p>
          {d.topRepos.length === 0 ? (
            <p className="text-sm text-faint">{t.noRepos}</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {d.topRepos.map((r) => (
                <li key={r.name} className="flex items-center justify-between gap-2">
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-w-0 truncate hover:underline"
                  >
                    {r.name}
                  </a>
                  <span className="shrink-0 font-mono text-xs text-muted">
                    ★ {r.stars}
                    {r.language ? ` · ${r.language}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="mt-6">
        <ActivityTabs
          activity={d.activity}
          t={{ recent: t.recent, commits: t.commits, prs: t.prs, issues: t.issues, none: t.none }}
        />
      </div>
    </Card>
  );
}
