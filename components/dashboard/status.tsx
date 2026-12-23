import { Fragment } from "react";
import { getStatus, type Health } from "@/lib/data/status";
import { Card, Badge } from "@/components/ui/primitives";
import { localTerm } from "@/lib/i18n/format";
import { getDict, getLang } from "@/lib/i18n/server";

const tone: Record<Health, "ok" | "warn" | "bad" | "neutral"> = {
  healthy: "ok",
  degraded: "warn",
  offline: "bad",
  unmonitored: "neutral",
};

const time = (ms: number | null) => (ms === null ? "—" : `${ms} ms`);

export async function StatusCard() {
  const [lang, dict] = await Promise.all([getLang(), getDict()]);
  const t = dict.home.status;
  const services = await getStatus();
  return (
    <Card title={t.title} className="md:col-span-3">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[360px] text-left text-sm">
          <thead className="text-xs text-faint">
            <tr>
              <th className="pb-2 font-normal">{t.service}</th>
              <th className="pb-2 font-normal">{t.status}</th>
              <th className="pb-2 font-normal">{t.response}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {services.map((s) => (
              <Fragment key={s.name}>
                <tr className={s.providers && "border-b-0!"}>
                  <td className="py-2.5">{localTerm(s.name, lang)}</td>
                  <td>
                    <Badge tone={tone[s.health]}>{t.health[s.health]}</Badge>
                  </td>
                  <td className="font-mono text-xs text-muted">{!s.providers && time(s.ms)}</td>
                </tr>
                {s.providers?.map((p, i, all) => (
                  <tr key={p.name} className={i < all.length - 1 ? "border-b-0!" : undefined}>
                    <td className="pb-2.5">
                      <span aria-hidden className="mr-2 font-mono text-faint">
                        {i === all.length - 1 ? "└─" : "├─"}
                      </span>
                      {localTerm(p.name, lang)}{" "}
                      <span className="ml-1 text-xs text-muted">{t.role[p.role]}</span>
                    </td>
                    <td className="pb-2.5">
                      <Badge tone={tone[p.health]}>{t.health[p.health]}</Badge>
                    </td>
                    <td className="pb-2.5 font-mono text-xs text-muted">{time(p.ms)}</td>
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
