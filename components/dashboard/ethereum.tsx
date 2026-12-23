import { getEthereum } from "@/lib/data/ethereum";
import { ArrowUpRight } from "lucide-react";
import { fill, localCount, localDecimal, localTerm } from "@/lib/i18n/format";
import { getDict, getLang } from "@/lib/i18n/server";
import { Heatmap } from "@/components/ui/heatmap";
import { Card, Stat, Badge, EmptyState } from "@/components/ui/primitives";

const scan = "https://etherscan.io";
const more =
  "inline-flex items-center gap-1 text-sm text-muted transition-colors hover:text-violet";

export async function EthereumCard() {
  const [lang, dict] = await Promise.all([getLang(), getDict()]);
  const t = dict.home.eth;
  const { data: d, sample } = await getEthereum();
  return (
    <Card title={t.title} sample={sample && dict.home.sample} className="md:col-span-3">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:items-center">
        <div className="bg-carbon p-4 text-white">
          <p className="font-mono text-xs text-white/60">{d.ens ?? t.noEns}</p>
          <a
            href={`${scan}/address/${d.address}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 block font-mono text-xs break-all hover:underline"
          >
            {d.address}
          </a>
          <p className="mt-3">
            <Badge>{d.network}</Badge>
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat label={t.balance}>{localDecimal(d.balance, lang)} ETH</Stat>
          <Stat label={t.txs}>
            {lang === "id" ? d.txCountLabel.replace(",", ".") : d.txCountLabel}
          </Stat>
          <Stat label={t.first}>{d.firstSeen}</Stat>
          <Stat label={t.failed}>{d.failed}</Stat>
        </div>
      </div>
      <p className="mt-6 mb-2 text-xs text-faint">{fill(t.heat, { n: d.heatTotal })}</p>
      <Heatmap
        weeks={d.heatmap.map((w) => w.map((c) => ({ ...c, label: localCount(c.label, lang) })))}
        hint={fill(t.count, { n: d.heatTotal })}
        aria={fill(t.heatAria, { n: d.heatTotal })}
        t={dict.home.heatmap}
      />
      <p className="mt-6 mb-2 text-xs text-faint">{t.latest}</p>
      {d.txs.length === 0 ? (
        <EmptyState>{t.none}</EmptyState>
      ) : (
        <ul className="divide-y divide-line text-sm">
          {d.txs.map((tx) => (
            <li
              key={tx.hash}
              className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 py-2"
            >
              <a
                href={`${scan}/tx/${tx.hash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-xs text-muted hover:text-violet hover:underline"
              >
                {tx.direction === "in" ? "↓" : "↑"} {tx.hash.slice(0, 10)}…
              </a>
              <span className="min-w-0 flex-1 truncate px-2 text-center text-xs">
                {localTerm(tx.method, lang)}
              </span>
              <span className="text-right">
                {tx.value === "0.0000 ETH" ? (
                  <span className="text-faint" title={t.feeHint}>
                    {fill(t.fee, { fee: localDecimal(tx.fee, lang) })}
                  </span>
                ) : (
                  localDecimal(tx.value, lang)
                )}
              </span>
              <span className="font-mono text-xs text-faint">{localTerm(tx.when, lang)}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-4">
        <a
          className={more}
          href={`${scan}/address/${d.address}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t.view} <ArrowUpRight size={14} aria-hidden />
        </a>
        <a
          className={more}
          href={`${scan}/txs?a=${d.address}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t.all} <ArrowUpRight size={14} aria-hidden />
        </a>
        <a
          className={more}
          href={`${scan}/address/${d.address}#tokentxns`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t.tokens} <ArrowUpRight size={14} aria-hidden />
        </a>
      </div>
    </Card>
  );
}
