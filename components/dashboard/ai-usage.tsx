import { getAiUsage, type Line } from "@/lib/data/ai-usage";
import { Card, Stat } from "@/components/ui/primitives";
import { Heatmap } from "@/components/ui/heatmap";
import { Bar } from "@/components/ui/motion";
import { profile } from "@/lib/profile";
import { cn } from "@/lib/utils";
import { fill, intl } from "@/lib/i18n/format";
import { getDict, getLang } from "@/lib/i18n/server";
import { UsageTabs } from "./ai-usage-tabs";

const modes = ["tokens", "cost"] as const;
type Mode = (typeof modes)[number];

export async function AiUsageCard() {
  const [lang, dict] = await Promise.all([getLang(), getDict()]);
  const t = dict.home.aiUsage;
  const { data: d, sample } = await getAiUsage();
  const count = (n: number) =>
    n.toLocaleString(intl[lang], { notation: "compact", maximumFractionDigits: 1 });
  const usd = (n: number) => {
    const digits = n > 0 && n < 10 ? 2 : 0;
    return n.toLocaleString(intl[lang], {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
  };
  const percent = (n: number) =>
    (n / 100).toLocaleString(intl[lang], { style: "percent", maximumFractionDigits: 1 });
  const day = (iso: string) =>
    new Date(iso).toLocaleDateString(intl[lang], {
      timeZone: "UTC",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  const updated = `${new Date(d.updatedAt).toLocaleString(intl[lang], {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })} WIB`;

  const rest = d.rest && { ...d.rest, name: t.rest, models: [] as Line[] };
  const groups = rest ? [...d.groups, rest] : d.groups;

  const row = (line: Line, mode: Mode, max: number, isGroup: boolean) => {
    const value = line[mode];
    return (
      <tr key={line.name} className={isGroup ? "font-medium" : "text-muted"}>
        <th
          scope="row"
          className={cn(
            "w-full py-1.5 pr-3 text-left",
            isGroup ? "font-medium" : "pl-3 font-normal sm:pl-4",
          )}
        >
          <div className="items-center gap-4 sm:flex">
            <span className="block [overflow-wrap:anywhere] sm:w-52 sm:shrink-0">{line.name}</span>
            {value !== null && (
              <div className="mt-1 sm:mt-0 sm:flex-1">
                <Bar percent={(value / max) * 100} />
              </div>
            )}
          </div>
        </th>
        <td className="py-1.5 pl-3 text-right font-mono text-xs whitespace-nowrap">
          {line.cost === null ? "—" : usd(line.cost)}
        </td>
        <td className="py-1.5 pl-3 text-right font-mono text-xs whitespace-nowrap">
          {count(line.tokens)}
        </td>
      </tr>
    );
  };

  const panel = (mode: Mode) => {
    const max = Math.max(1, ...groups.map((g) => g[mode] ?? 0));
    const label = mode === "tokens" ? t.heatTokens : t.heatCost;
    return (
      <>
        <Heatmap
          weeks={d.weeks.map((w) =>
            w.map((x) => ({
              l: mode === "tokens" ? x.tokenLevel : x.costLevel,
              label:
                mode === "tokens"
                  ? fill(t.dayTokens, { n: count(x.tokens), date: day(x.date) })
                  : fill(t.dayCost, { n: usd(x.cost), date: day(x.date) }),
            })),
          )}
          hint={label}
          aria={label}
          t={dict.home.heatmap}
        />
        <table className="mt-6 w-full text-sm">
          <thead className="border-b border-line text-xs text-faint">
            <tr>
              <th scope="col" className="pb-2 text-left font-normal">
                {t.model}
              </th>
              <th scope="col" className="pb-2 pl-3 text-right font-normal">
                {t.cost}
              </th>
              <th scope="col" className="pb-2 pl-3 text-right font-normal">
                {t.tokens}
              </th>
            </tr>
          </thead>
          {groups.map((g) => (
            <tbody key={g.name} className="border-b border-line">
              {row(g, mode, max, true)}
              {g.models.map((m) => row(m, mode, max, false))}
            </tbody>
          ))}
        </table>
      </>
    );
  };

  return (
    <Card
      title={t.title}
      sample={sample && dict.home.sample}
      className="md:col-span-3"
      action={
        <a
          href={`https://tokscale.ai/u/${profile.github}`}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-xs text-muted hover:text-fg hover:underline"
        >
          Tokscale ↗
        </a>
      }
    >
      <p className="mb-4 text-sm text-muted">
        {fill(t.summary, { tokens: count(d.tokens), cost: usd(d.cost), date: day(d.since) })}
      </p>
      <div className="mb-6 grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-6">
        <Stat label={t.active}>{d.activeDays.toLocaleString(intl[lang])}</Stat>
        <Stat label={t.streak}>
          {d.longestStreak} <span className="font-mono text-xs text-muted">{t.days}</span>
        </Stat>
        <div className="max-sm:col-span-2">
          <Stat label={t.busiest}>
            {count(d.busiest.tokens)}{" "}
            <span className="font-mono text-xs text-muted">· {day(d.busiest.date)}</span>
          </Stat>
        </div>
      </div>
      <UsageTabs label={t.view} tabs={modes.map((id) => ({ id, name: t[id], panel: panel(id) }))} />
      {d.apps.length > 0 && (
        <div className="mt-6">
          <p className="mb-2 text-xs text-faint">{t.apps}</p>
          <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
            {d.apps.map((a) => (
              <li key={a.name}>
                {a.name === "other" ? t.rest : a.name}{" "}
                <span className="font-mono text-xs text-muted">{percent(a.percent)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-4 text-xs text-faint">
        {t.note} {fill(t.updated, { date: updated })}.
      </p>
    </Card>
  );
}
