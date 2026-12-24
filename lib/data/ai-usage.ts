import { cacheLife } from "next/cache";
import type { Payload } from "@/scripts/lib/ai-usage.mjs";
import { HEATMAP_WEEKS, MS_PER_DAY } from "@/lib/constants";
import { reportError } from "@/lib/report";
import { kv, kvOn } from "@/lib/token-store";
import type { Widget } from "@/lib/utils";
import { samplePayload } from "./samples/ai-usage";

// Level -1 marks a slot after today.
type Day = {
  date: string;
  tokens: number;
  cost: number;
  tokenLevel: number;
  costLevel: number;
};
export type Line = { name: string; tokens: number; cost: number | null; calls: number };
export type AiUsage = {
  tokens: number;
  cost: number;
  calls: number;
  since: string;
  updatedAt: string;
  weeks: Day[][];
  groups: (Line & { models: Line[] })[];
  rest: Line | null;
};

const TOP_MODELS = 10;
const WIB_MS = 7 * 3_600_000;

const add = (name: string, lines: Omit<Line, "name">[]): Line => ({
  name,
  tokens: lines.reduce((n, l) => n + l.tokens, 0),
  cost: lines.every((l) => l.cost === null) ? null : lines.reduce((n, l) => n + (l.cost ?? 0), 0),
  calls: lines.reduce((n, l) => n + l.calls, 0),
});

// 0 for no usage, then 1-4 by quartile of the days that have some.
function levels(values: number[]) {
  const used = values.filter((v) => v > 0);
  return (v: number) =>
    v > 0 ? Math.ceil((4 * used.filter((u) => u <= v).length) / used.length) : 0;
}

// Weeks × 7 days, Sunday first, ending today in WIB.
function buildWeeks(days: Payload["days"], now: Date): Day[][] {
  const today = Math.floor((now.getTime() + WIB_MS) / MS_PER_DAY);
  const start = today - ((today + 4) % 7) - HEATMAP_WEEKS * 7;
  const byDate = new Map(days.map(([date, tokens, cost]) => [date, { tokens, cost }]));
  const tokenLevel = levels(days.map((d) => d[1]));
  const costLevel = levels(days.map((d) => d[2]));
  return Array.from({ length: HEATMAP_WEEKS + 1 }, (_, w) =>
    Array.from({ length: 7 }, (_, i) => {
      const n = start + w * 7 + i;
      const date = new Date(n * MS_PER_DAY).toISOString().slice(0, 10);
      if (n > today) return { date, tokens: 0, cost: 0, tokenLevel: -1, costLevel: -1 };
      const { tokens, cost } = byDate.get(date) ?? { tokens: 0, cost: 0 };
      return { date, tokens, cost, tokenLevel: tokenLevel(tokens), costLevel: costLevel(cost) };
    }),
  );
}

export function buildUsage(p: Payload, now: Date): AiUsage {
  const named = p.models.filter((m) => m.maker !== "other").sort((a, b) => b.tokens - a.tokens);
  const top = named.slice(0, TOP_MODELS);
  const others = [...named.slice(TOP_MODELS), ...p.models.filter((m) => m.maker === "other")];
  const groups = [...new Set(top.map((m) => m.maker))].map((maker) => {
    const models = top.filter((m) => m.maker === maker);
    return {
      ...add(maker, models),
      models: models.map(({ model, tokens, cost, calls }) => ({
        name: model,
        tokens,
        cost,
        calls,
      })),
    };
  });
  const total = add("total", p.models);
  return {
    tokens: total.tokens,
    cost: total.cost ?? 0,
    calls: total.calls,
    since: p.since,
    updatedAt: p.updatedAt,
    weeks: buildWeeks(p.days, now),
    groups: groups.sort((a, b) => b.tokens - a.tokens),
    rest: others.length ? add("other", others) : null,
  };
}

function parse(stored: string): Payload {
  const p = JSON.parse(stored) as Payload | null;
  if (p?.v !== 1 || !Array.isArray(p.days) || !Array.isArray(p.models))
    throw new Error("Stored AI usage has an unexpected format");
  return p;
}

export async function getAiUsage(): Promise<Widget<AiUsage>> {
  "use cache";
  const now = new Date();
  try {
    // kv() throws on an outage, unlike tokens.get(), so a failure is reported and not read as "empty".
    const stored = kvOn ? await kv("GET", "usage:ai") : null;
    if (stored) {
      const data = buildUsage(parse(String(stored)), now);
      cacheLife("hours");
      return { data, sample: false };
    }
  } catch (err) {
    reportError("ai-usage", err);
  }
  // Sample data is only cached briefly, so real totals return once KV recovers.
  cacheLife("minutes");
  return { data: buildUsage(samplePayload(now), now), sample: true };
}
