import { getAnalytics } from "@/lib/data/analytics";
import { Card, Stat } from "@/components/ui/primitives";
import { Counter } from "@/components/ui/motion";
import type { Lang } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { fill, intl, localTerm } from "@/lib/i18n/format";
import { getDict, getLang } from "@/lib/i18n/server";

function List({
  title,
  rows,
  lang,
}: {
  title: string;
  rows: { label: string; value: number }[];
  lang: Lang;
}) {
  return (
    <div>
      <p className="mb-2 text-xs text-faint">{title}</p>
      <ul className="space-y-1 text-sm">
        {rows.map((r) => (
          <li key={r.label} className="flex justify-between gap-2">
            <span className="truncate">{localTerm(r.label, lang)}</span>
            <span className="font-mono text-xs text-muted">
              {r.value.toLocaleString(intl[lang])}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const countries = {
  en: new Intl.DisplayNames("en", { type: "region" }),
  id: new Intl.DisplayNames("id", { type: "region" }),
};
const countryName = (c: string, lang: Lang) => {
  try {
    return countries[lang].of(c) ?? c;
  } catch {
    return c;
  }
};

function Chart({
  daily,
  lang,
  t,
}: {
  daily: { date: string; visitors: number; pageviews: number }[];
  lang: Lang;
  t: Dict["home"]["analytics"];
}) {
  const max = Math.max(...daily.map((d) => d.pageviews), 1);
  const fmt = (d: string) =>
    new Date(`${d}T00:00:00Z`).toLocaleDateString(lang === "en" ? "en-GB" : intl[lang], {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
  return (
    <figure className="mt-8" aria-label={t.chart}>
      <div className="mb-2 flex items-center gap-4 text-xs text-faint">
        <span className="flex items-center gap-1.5">
          <i className="size-2 bg-wisteria" />
          {t.views}
        </span>
        <span className="flex items-center gap-1.5">
          <i className="size-2 bg-violet" />
          {t.visitors}
        </span>
      </div>
      <div className="flex h-32 items-end gap-[3px] border-b border-line">
        {daily.map((d) => (
          <div
            key={d.date}
            title={fill(t.day, {
              date: fmt(d.date),
              views: d.pageviews,
              visitors: d.visitors,
            })}
            className="relative flex h-full flex-1 items-end hover:bg-tint"
          >
            <div
              className="absolute inset-x-0 bottom-0 bg-wisteria"
              style={{ height: `${(d.pageviews / max) * 100}%`, minHeight: d.pageviews ? 2 : 0 }}
            />
            <div
              className="absolute inset-x-0 bottom-0 bg-violet"
              style={{ height: `${(d.visitors / max) * 100}%`, minHeight: d.visitors ? 2 : 0 }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between font-mono text-xs text-faint">
        <span>{fmt(daily[0].date)}</span>
        <span>{fmt(daily[daily.length - 1].date)}</span>
      </div>
    </figure>
  );
}

export async function AnalyticsCard() {
  const [lang, dict] = await Promise.all([getLang(), getDict()]);
  const t = dict.home.analytics;
  const { data: d, sample } = await getAnalytics();
  return (
    <Card
      title={fill(t.title, { provider: d.provider })}
      sample={sample && dict.home.sample}
      className="md:col-span-3"
    >
      <div className="grid grid-cols-3 gap-3 sm:gap-6">
        <Stat label={t.visitors}>
          <Counter value={d.visitors} />
        </Stat>
        <Stat label={t.views}>
          <Counter value={d.pageviews} />
        </Stat>
        <Stat label={t.ratio}>
          {(d.pageviews / Math.max(d.visitors, 1)).toLocaleString(intl[lang], {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
          })}
        </Stat>
      </div>
      {d.daily.length > 1 && <Chart daily={d.daily} lang={lang} t={t} />}
      <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
        <List lang={lang} title={t.pages} rows={d.pages} />
        <List lang={lang} title={t.referrers} rows={d.referrers} />
        <List
          lang={lang}
          title={t.countries}
          rows={d.countries.map((r) => ({ ...r, label: countryName(r.label, lang) }))}
        />
        <List lang={lang} title={t.devices} rows={d.devices} />
      </div>
    </Card>
  );
}
