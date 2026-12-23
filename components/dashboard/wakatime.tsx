import { getWakatime } from "@/lib/data/wakatime";
import { Card, Stat, Badge } from "@/components/ui/primitives";
import { Bar } from "@/components/ui/motion";
import { fill, intl, localDate, localDuration, localTerm } from "@/lib/i18n/format";
import { getDict, getLang } from "@/lib/i18n/server";

function Breakdown({
  title,
  empty,
  rows,
}: {
  title: string;
  empty: string;
  rows: { name: string; percent: number }[];
}) {
  return (
    <div>
      <p className="mb-2 text-xs text-faint">{title}</p>
      {rows.length === 0 ? (
        <p className="text-sm text-faint">{empty}</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.name} className="text-sm">
              <div className="mb-1 flex justify-between">
                <span>{r.name}</span>
                <span className="font-mono text-xs text-muted">{r.percent}%</span>
              </div>
              <Bar percent={r.percent} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export async function WakatimeCard() {
  const [lang, dict] = await Promise.all([getLang(), getDict()]);
  const t = dict.home.waka;
  const { data: d, sample } = await getWakatime();
  const time = (text: string) => localDuration(text, lang);
  const hours = (seconds: number) =>
    (seconds / 3600).toLocaleString(intl[lang], {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
  const named = (rows: { name: string; percent: number }[]) =>
    rows.map((r) => ({ ...r, name: localTerm(r.name, lang) }));
  const maxDay = Math.max(1, ...d.daily.map((x) => x.seconds));
  const aiPct = Math.round((d.ai.aiLines / Math.max(1, d.ai.aiLines + d.ai.humanLines)) * 100);
  return (
    <Card title="WakaTime" sample={sample && dict.home.sample} className="md:col-span-2">
      <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
        <Stat label={t.total}>{time(d.total)}</Stat>
        <Stat label={t.today}>{time(d.today)}</Stat>
        <Stat label={t.week}>{time(d.week)}</Stat>
        <Stat label={t.last}>{localTerm(localDate(d.lastActivity, lang), lang)}</Stat>
        <Stat label={t.average}>{time(d.dailyAverage)}</Stat>
        <Stat label={t.best}>{time(d.bestDay)}</Stat>
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div>
          <p className="mb-3 text-xs text-faint">{t.time}</p>
          <div className="flex h-28 items-end gap-2" role="img" aria-label={t.timeAria}>
            {d.daily.map((x, i) => (
              <div
                key={i}
                className="group/b flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
              >
                <div
                  className="peer w-full bg-violet transition-opacity hover:opacity-80"
                  style={{ height: `${Math.max(2, (x.seconds / maxDay) * 100)}%` }}
                  title={fill(t.hours, { day: localTerm(x.day, lang), n: hours(x.seconds) })}
                />
                <span className="group-hover/b:text-fg font-mono text-xs text-faint transition-colors">
                  {fill(t.hoursShort, { day: localTerm(x.day, lang), n: hours(x.seconds) })}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-3 text-xs text-faint">{t.ai}</p>
          <div className="grid grid-cols-3 gap-3">
            <Stat label={t.sessions}>{d.ai.sessions}</Stat>
            <Stat label={t.prompts}>{d.ai.prompts}</Stat>
            <Stat label={t.aiLines}>{d.ai.aiLines.toLocaleString(intl[lang])}</Stat>
          </div>
          <div
            className="mt-4 flex h-2 overflow-hidden bg-line"
            role="img"
            aria-label={fill(t.aiShare, { n: aiPct })}
          >
            <div className="bg-violet" style={{ width: `${aiPct}%` }} />
          </div>
          <p className="mt-1.5 flex justify-between text-xs text-faint">
            <span>AI {aiPct}%</span>
            <span>
              {t.human} {100 - aiPct}%
            </span>
          </p>
          {d.ai.models.length > 0 && (
            <p className="mt-3 flex flex-wrap gap-1.5">
              {d.ai.models.map((m) => (
                <Badge key={m.name}>{m.name}</Badge>
              ))}
            </p>
          )}
        </div>
      </div>
      <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        <Breakdown title={t.categories} empty={t.empty} rows={named(d.categories)} />
        <Breakdown title={t.languages} empty={t.empty} rows={named(d.languages)} />
        <Breakdown title={t.editors} empty={t.empty} rows={named(d.editors)} />
        <Breakdown title={t.os} empty={t.empty} rows={named(d.os)} />
      </div>
    </Card>
  );
}
